import { expect, test } from "@playwright/test";
import { createPublicClient, defineChain, encodeFunctionData, http } from "viem";
import { campaignFactoryAbi, localDeployment } from "@fundflow/contract-interface";
import { database } from "../../../apps/api/src/db.js";
import { scanDeployment } from "../../../apps/api/src/indexer/scanner.js";

const chain = defineChain({ id: 31337, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain, transport: http() });
async function localRpc<T>(method: string, params: unknown[] = []): Promise<T> {
  const response = await fetch("http://127.0.0.1:8545", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const result = await response.json() as { result?: T; error?: { message: string } };
  if (result.error) throw new Error(result.error.message);
  return result.result as T;
}

test("rolls back an orphaned checkpoint after a local chain rewind and replays canonical history", async () => {
  const initial = await scanDeployment();
  const beforeSnapshotTip = await client.getBlockNumber({ cacheTime: 0 });
  const snapshot = await localRpc<string>("evm_snapshot");
  const accounts = await client.request({ method: "eth_accounts" });
  const block = await client.getBlock({ blockNumber: beforeSnapshotTip });
  const txHash = await localRpc<`0x${string}`>("eth_sendTransaction", [{
    from: accounts[0], to: localDeployment.factoryAddress,
    data: encodeFunctionData({ abi: campaignFactoryAbi, functionName: "createCampaign", args: [1n, block.timestamp + 86_400n, `0x${"1".repeat(64)}`, ["Orphan reorg campaign"], [10_000]] }),
  }]);
  const receipt = await client.waitForTransactionReceipt({ hash: txHash });
  expect(receipt.blockNumber).toBeGreaterThan(beforeSnapshotTip);
  const orphanAddress = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignCount" }) - 1n] });
  const extended = await scanDeployment();
  expect(BigInt(extended.indexedThrough)).toBeGreaterThan(BigInt(initial.indexedThrough));
  expect(await database.campaign.findUnique({ where: { address: orphanAddress.toLowerCase() } })).not.toBeNull();

  expect(await localRpc<boolean>("evm_revert", [snapshot])).toBe(true);
  const recovered = await scanDeployment();
  expect(recovered.indexedThrough).toBe(initial.indexedThrough);
  const deployment = await database.deployment.findUniqueOrThrow({ where: { id: localDeployment.deploymentId } });
  expect(deployment.indexedThrough.toString()).toBe(initial.indexedThrough);
  const orphanBlocks = await database.block.count({ where: { deploymentId: localDeployment.deploymentId, number: { gt: BigInt(initial.indexedThrough) } } });
  expect(orphanBlocks).toBe(0);
  expect(await database.campaign.findUnique({ where: { address: orphanAddress.toLowerCase() } })).toBeNull();
});
