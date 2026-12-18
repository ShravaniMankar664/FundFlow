import "dotenv/config";
import { createPublicClient, decodeEventLog, http, type PublicClient } from "viem";
import { campaignFactoryAbi, fundFlowEscrowAbi, localDeployment } from "@fundflow/contract-interface";
import { database } from "../db.js";
import { rollbackAfterBlock, storeIndexedBlock, storeIndexedEvent } from "./store.js";

const chainId = Number(process.env.CHAIN_ID ?? 31337);
const chain = { id: chainId, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [process.env.LOCAL_CHAIN_RPC_URL ?? "http://127.0.0.1:8545"] } } } as const;
const client = createPublicClient({ chain, transport: http() });

type Deployment = typeof localDeployment;
type RawLog = { address: `0x${string}`; blockNumber: bigint | null; blockHash: `0x${string}` | null; transactionHash: `0x${string}` | null; logIndex: number | null; data: `0x${string}`; topics: readonly [`0x${string}`, ...`0x${string}`[]] };

async function registerDeployment(deployment: Deployment, rpc: PublicClient) {
  const network = await rpc.getChainId();
  if (network !== deployment.chainId) throw new Error(`RPC chain ${network} does not match deployment chain ${deployment.chainId}.`);
  const genesis = await rpc.getBlock({ blockNumber: 0n });
  if (genesis.hash?.toLowerCase() !== deployment.genesisBlockHash.toLowerCase()) throw new Error("Local chain was reset or deployment belongs to a different genesis block.");
  await database.deployment.upsert({
    where: { id: deployment.deploymentId },
    create: { id: deployment.deploymentId, chainId: String(deployment.chainId), factoryAddress: deployment.factoryAddress, genesisBlockHash: deployment.genesisBlockHash, deploymentBlock: BigInt(deployment.deploymentBlock), runId: deployment.runId, indexedThrough: BigInt(deployment.deploymentBlock) - 1n },
    update: {},
  });
}

async function recoverReorg(rpc: PublicClient, deploymentId: string) {
  const projection = await database.deployment.findUniqueOrThrow({ where: { id: deploymentId } });
  let cursor = projection.indexedThrough;
  while (cursor >= projection.deploymentBlock) {
    const local = await database.block.findUnique({ where: { deploymentId_number: { deploymentId, number: cursor } } });
    if (local) {
      const canonical = await rpc.getBlock({ blockNumber: cursor });
      if (canonical.hash?.toLowerCase() === local.hash.toLowerCase()) return;
    }
    cursor -= 1n;
  }
  const ancestor = projection.deploymentBlock - 1n;
  await rollbackAfterBlock(database, deploymentId, ancestor);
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
  const tip = await rpc.getBlockNumber();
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
        parentHash: block.parentHash, contractAddress: log.address, eventName: event.eventName, payload,
      });
      if (event.eventName === "CampaignCreated" && typeof payload.escrow === "string") discovered.add(payload.escrow.toLowerCase());
    }
    await storeIndexedBlock(database, { deploymentId: deployment.deploymentId, chainId: String(deployment.chainId), genesisBlockHash: deployment.genesisBlockHash, factoryAddress: deployment.factoryAddress, deploymentBlock: BigInt(deployment.deploymentBlock), runId: deployment.runId, number, hash: block.hash, parentHash: block.parentHash });
  }
  return { indexedThrough: tip.toString(), events: await database.chainEvent.count({ where: { deploymentId: deployment.deploymentId } }), campaigns: discovered.size };
}

if (process.argv[1]?.endsWith("scanner.ts")) {
  scanDeployment().then((summary) => { console.log(JSON.stringify(summary)); return database.$disconnect(); })
    .catch(async (error: unknown) => { console.error(error); await database.$disconnect(); process.exitCode = 1; });
}
