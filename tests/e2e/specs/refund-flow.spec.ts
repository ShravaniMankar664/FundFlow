import { expect, test, type Page } from "@playwright/test";
import { createPublicClient, defineChain, encodeFunctionData, http, parseEther, type Hash } from "viem";
import { campaignFactoryAbi, fundFlowEscrowAbi, localDeployment } from "@fundflow/contract-interface";
import { connectLocalWallet, selectLocalAccount } from "./local-wallet.js";

const chain = defineChain({ id: 31337, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain, transport: http() });
let chainSnapshot = "";
async function localRpc(method: string, params: unknown[] = []) {
  const response = await fetch("http://127.0.0.1:8545", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const result = await response.json() as { result?: unknown; error?: { message: string } };
  if (result.error) throw new Error(result.error.message);
  return result.result;
}
function deadlineAfter(base: number) {
  const date = new Date(base + 12 * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
async function send(page: Page, tx: { from: string; to: string; data: `0x${string}`; value?: `0x${string}` }) {
  const hash = await page.evaluate(async (request) => {
    const provider = (window as Window & { ethereum: { request: (arg: { method: string; params: unknown[] }) => Promise<string> } }).ethereum;
    return provider.request({ method: "eth_sendTransaction", params: [request] });
  }, tx) as Hash;
  await client.waitForTransactionReceipt({ hash });
}

test.beforeEach(async () => { chainSnapshot = await localRpc("evm_snapshot") as string; });
test.afterEach(async () => { if (chainSnapshot) { await localRpc("evm_revert", [chainSnapshot]); chainSnapshot = ""; } });

test("a failed fundraising campaign lets a contributor claim the full proportional refund", async ({ page }) => {
  await connectLocalWallet(page);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await page.getByRole("button", { name: /injected|metamask/i }).click();
  await page.getByLabel("Campaign title").fill("Refund lifecycle test");
  await page.getByLabel("Description").fill("A local campaign that intentionally misses its funding goal.");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Goal in ETH").fill("1");
  const latestBlock = await client.getBlock({ blockTag: "latest" });
  await page.getByLabel("Funding deadline").fill(deadlineAfter(Math.max(Date.now(), Number(latestBlock.timestamp) * 1000)));
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Milestone 1 name").fill("Delivery");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByRole("button", { name: /review, sign & confirm/i }).click();
  await expect(page.getByText(/campaign metadata verified against the factory and escrow/i)).toBeVisible({ timeout: 20_000 });
  const count = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignCount" });
  const escrow = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [count - 1n] });
  const accounts = await client.request({ method: "eth_accounts" });
  const contributor = String(accounts[1]);
  await send(page, { from: contributor, to: escrow, data: encodeFunctionData({ abi: fundFlowEscrowAbi, functionName: "contribute" }), value: `0x${parseEther("0.5").toString(16)}` });
  await localRpc("evm_increaseTime", [43_201]);
  await localRpc("evm_mine");
  await send(page, { from: contributor, to: escrow, data: encodeFunctionData({ abi: fundFlowEscrowAbi, functionName: "finalizeFunding" }) });

  await page.goto(`/campaigns/${escrow}`);
  await selectLocalAccount(page, 1);
  await expect(page.getByRole("heading", { name: "Refundable funds" })).toBeVisible();
  await expect(page.getByText("Your contribution: 0.5 ETH. Refunds use the fixed on-chain pool and contribution denominator.")).toBeVisible();
  await page.getByRole("button", { name: "Claim refund" }).click();
  await expect.poll(() => client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "hasClaimedRefund", args: [contributor as `0x${string}`] }), { timeout: 15_000 }).toBe(true);
});
