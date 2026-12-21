import "../env.js";
import { createPublicClient, decodeEventLog, http, type PublicClient } from "viem";
import { campaignFactoryAbi, fundFlowEscrowAbi, localDeployment } from "@fundflow/contract-interface";
import { database } from "../db.js";
import { resetIndexedDeployment, rollbackAfterBlock, storeIndexedBlock, storeIndexedEvent } from "./store.js";
import { rebuildProjections } from "./projector.js";

const chainId = Number(process.env.CHAIN_ID ?? 31337);
const chain = { id: chainId, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [process.env.LOCAL_CHAIN_RPC_URL ?? "http://127.0.0.1:8545"] } } } as const;
const client = createPublicClient({ chain, transport: http(), cacheTime: 0 });

type Deployment = typeof localDeployment;
type RawLog = { address: `0x${string}`; blockNumber: bigint | null; blockHash: `0x${string}` | null; transactionHash: `0x${string}` | null; logIndex: number | null; data: `0x${string}`; topics: readonly [`0x${string}`, ...`0x${string}`[]] };

async function registerDeployment(deployment: Deployment, rpc: PublicClient) {
  const network = await rpc.getChainId();
  if (network !== deployment.chainId) throw new Error(`RPC chain ${network} does not match deployment chain ${deployment.chainId}.`);
  const genesis = await rpc.getBlock({ blockNumber: 0n });
  if (genesis.hash?.toLowerCase() !== deployment.genesisBlockHash.toLowerCase()) throw new Error("Local chain was reset or deployment belongs to a different genesis block.");
  const existing = await database.deployment.findUnique({ where: { id: deployment.deploymentId } });
  if (existing && (existing.chainId !== String(deployment.chainId) || existing.genesisBlockHash.toLowerCase() !== deployment.genesisBlockHash.toLowerCase() || existing.factoryAddress.toLowerCase() !== deployment.factoryAddress.toLowerCase() || existing.runId !== deployment.runId || existing.deploymentBlock !== BigInt(deployment.deploymentBlock))) {
    throw new Error("Deployment identity mismatch. Reset the local deployment record before indexing a different chain run.");
  }
  await database.deployment.upsert({
    where: { id: deployment.deploymentId },
    create: { id: deployment.deploymentId, chainId: String(deployment.chainId), factoryAddress: deployment.factoryAddress, genesisBlockHash: deployment.genesisBlockHash, deploymentBlock: BigInt(deployment.deploymentBlock), runId: deployment.runId, indexedThrough: BigInt(deployment.deploymentBlock) - 1n },
    update: {},
  });
}

async function recoverReorg(rpc: PublicClient, deploymentId: string) {
  const projection = await database.deployment.findUniqueOrThrow({ where: { id: deploymentId } });
  let cursor = projection.indexedThrough;
  let ancestor = projection.deploymentBlock - 1n;
  while (cursor >= projection.deploymentBlock) {
    const local = await database.block.findUnique({ where: { deploymentId_number: { deploymentId, number: cursor } } });
    if (local) {
      try {
        const canonical = await rpc.getBlock({ blockNumber: cursor });
        if (canonical.hash?.toLowerCase() === local.hash.toLowerCase()) { ancestor = cursor; break; }
      } catch { /* The chain may have shortened; keep searching for a common block. */ }
    }
    cursor -= 1n;
  }
  if (ancestor < projection.indexedThrough) await rollbackAfterBlock(database, deploymentId, ancestor);
}

async function loadOnChainMilestoneMetadata(rpc: PublicClient, deploymentId: string) {
  const events = await database.chainEvent.findMany({ where: { deploymentId, eventName: "CampaignCreated" }, select: { payloadJson: true } });
  const metadata = new Map<string, { milestones: { title: string; allocationBps: number }[] }>();
  for (const event of events) {
    const payload = JSON.parse(event.payloadJson) as { escrow?: string; metadataHash?: string };
    if (!payload.escrow || !payload.metadataHash) continue;
    try {
      const address = payload.escrow as `0x${string}`;
      const count = await rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "totalMilestones" });
      const milestones = await Promise.all(Array.from({ length: Number(count) }, async (_, index) => {
        const item = await rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "milestone", args: [BigInt(index)] });
        return { title: item.title, allocationBps: Number(item.allocationBps) };
      }));
      metadata.set(payload.metadataHash.toLowerCase(), { milestones });
    } catch { /* Keep the campaign out of the projection if RPC cannot confirm its schedule. */ }
  }
  return metadata;
}

function decode(raw: RawLog) {
  for (const abi of [campaignFactoryAbi, fundFlowEscrowAbi] as const) {
    try {
      return decodeEventLog({ abi, data: raw.data, topics: [...raw.topics] as [`0x${string}`, ...`0x${string}`[]], strict: false });
    } catch { /* Try the other contract's event ABI. */ }
  }
  return undefined;
}

/** Scan one canonical block at a time. Raw events and empty block checkpoints are durable and replay-safe. */
export async function scanDeployment(rpc: PublicClient = client, deployment: Deployment = localDeployment) {
  await registerDeployment(deployment, rpc);
  await recoverReorg(rpc, deployment.deploymentId);
  const tip = await rpc.getBlockNumber({ cacheTime: 0 });
  let state = await database.deployment.findUniqueOrThrow({ where: { id: deployment.deploymentId } });
  const discovered = new Set<string>();
  const creations = await database.chainEvent.findMany({ where: { deploymentId: deployment.deploymentId, eventName: "CampaignCreated" }, select: { payloadJson: true } });
  for (const item of creations) {
    const payload = JSON.parse(item.payloadJson) as { escrow?: string };
    if (payload.escrow) discovered.add(payload.escrow);
  }
  let from = state.indexedThrough + 1n;
  if (from < BigInt(deployment.deploymentBlock)) from = BigInt(deployment.deploymentBlock);
  for (let number = from; number <= tip; number += 1n) {
    const block = await rpc.getBlock({ blockNumber: number });
    if (!block.hash || !block.parentHash) throw new Error(`RPC returned an incomplete block ${number}.`);
    if (number > BigInt(deployment.deploymentBlock)) {
      const previous = await database.block.findUnique({ where: { deploymentId_number: { deploymentId: deployment.deploymentId, number: number - 1n } } });
      if (previous && previous.hash.toLowerCase() !== block.parentHash.toLowerCase()) {
        await recoverReorg(rpc, deployment.deploymentId);
        return scanDeployment(rpc, deployment);
      }
    }
    const addresses = [deployment.factoryAddress, ...discovered] as `0x${string}`[];
    const logs = await rpc.getLogs({ address: addresses, fromBlock: number, toBlock: number });
    for (const log of logs as unknown as RawLog[]) {
      const event = decode(log);
      if (!event || log.blockNumber === null || log.blockHash === null || log.transactionHash === null || log.logIndex === null) continue;
      const payload = event.args as Record<string, unknown>;
      await storeIndexedEvent(database, {
        deploymentId: deployment.deploymentId, chainId: String(deployment.chainId), genesisBlockHash: deployment.genesisBlockHash,
        factoryAddress: deployment.factoryAddress, deploymentBlock: BigInt(deployment.deploymentBlock), runId: deployment.runId,
        transactionHash: log.transactionHash, logIndex: log.logIndex, blockNumber: log.blockNumber, blockHash: log.blockHash,
        parentHash: block.parentHash, contractAddress: log.address.toLowerCase(), eventName: event.eventName, payload,
      });
      if (event.eventName === "CampaignCreated" && typeof payload.escrow === "string") discovered.add(payload.escrow.toLowerCase());
    }
    await storeIndexedBlock(database, { deploymentId: deployment.deploymentId, chainId: String(deployment.chainId), genesisBlockHash: deployment.genesisBlockHash, factoryAddress: deployment.factoryAddress, deploymentBlock: BigInt(deployment.deploymentBlock), runId: deployment.runId, number, hash: block.hash, parentHash: block.parentHash });
  }
  const onChainMetadata = await loadOnChainMilestoneMetadata(rpc, deployment.deploymentId);
  const projection = await rebuildProjections(database, deployment.deploymentId, onChainMetadata);
  return { indexedThrough: tip.toString(), events: await database.chainEvent.count({ where: { deploymentId: deployment.deploymentId } }), ...projection };
}

export async function resetAndRescan(deployment: Deployment = localDeployment, rpc: PublicClient = client) {
  await registerDeployment(deployment, rpc);
  await resetIndexedDeployment(database, deployment.deploymentId);
  return scanDeployment(rpc, deployment);
}

/** Compare the rebuilt read model to authoritative escrow storage before exposing it as reconciled. */
export async function reconcileProjection(rpc: PublicClient = client, deployment: Deployment = localDeployment) {
  const campaigns = await database.campaign.findMany({ where: { deploymentId: deployment.deploymentId }, include: { contributions: true } });
  const mismatches: string[] = [];
  const stateNames = ["Funding", "Active", "Halted", "Completed", "Cancelled"];
  for (const campaign of campaigns) {
    const address = campaign.address as `0x${string}`;
    const [creator, goal, totalRaised, currentMilestone, state] = await Promise.all([
      rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "creator" }),
      rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "goal" }),
      rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "totalRaised" }),
      rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "currentMilestone" }),
      rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "state" }),
    ]);
    if (creator.toLowerCase() !== campaign.creator.toLowerCase()) mismatches.push(`${address}: creator differs`);
    if (goal.toString() !== campaign.goalWei) mismatches.push(`${address}: goal wei differs`);
    if (totalRaised.toString() !== campaign.totalRaisedWei) mismatches.push(`${address}: raised wei differs`);
    if (Number(currentMilestone) !== campaign.currentMilestone) mismatches.push(`${address}: current milestone differs (chain=${currentMilestone}, projection=${campaign.currentMilestone})`);
    if (stateNames[Number(state)] !== campaign.status) mismatches.push(`${address}: state differs (chain=${stateNames[Number(state)]}, projection=${campaign.status})`);
    const walletTotals = new Map<string, bigint>();
    for (const contribution of campaign.contributions) walletTotals.set(contribution.walletAddress.toLowerCase(), (walletTotals.get(contribution.walletAddress.toLowerCase()) ?? 0n) + BigInt(contribution.amountWei));
    for (const [walletAddress, expected] of walletTotals) {
      const actual = await rpc.readContract({ address, abi: fundFlowEscrowAbi, functionName: "contributionOf", args: [walletAddress as `0x${string}`] });
      if (actual !== expected) mismatches.push(`${address}: contributor ${walletAddress} wei differs`);
    }
  }
  return { reconciled: mismatches.length === 0, campaigns: campaigns.length, mismatches };
}

if (process.argv[1]?.endsWith("scanner.ts")) {
  const task = process.argv.includes("--reset") ? resetAndRescan() : scanDeployment();
  task.then(async (summary) => {
    const result = process.argv.includes("--verify") ? { ...summary, reconciliation: await reconcileProjection() } : summary;
    console.log(JSON.stringify(result));
    if ("reconciliation" in result && !result.reconciliation.reconciled) process.exitCode = 2;
    await database.$disconnect();
  })
    .catch(async (error: unknown) => { console.error(error); await database.$disconnect(); process.exitCode = 1; });
}
