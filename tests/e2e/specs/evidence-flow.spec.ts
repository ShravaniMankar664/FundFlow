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
function after(baseTime: number, hours: number) {
  const date = new Date(baseTime + hours * 60 * 60 * 1000);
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

test("uploads evidence, commits it on-chain, and verifies the retrieved milestone commitment", async ({ page }, testInfo) => {
  await connectLocalWallet(page);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await page.getByRole("button", { name: /injected|metamask/i }).click();
  await page.getByLabel("Campaign title").fill("Evidence lifecycle test");
  await page.getByLabel("Description").fill("A complete local campaign for the evidence upload and verification workflow.");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Goal in ETH").fill("1");
  const latestBlock = await client.getBlock({ blockTag: "latest" });
  await page.getByLabel("Funding deadline").fill(after(Math.max(Date.now(), Number(latestBlock.timestamp) * 1000), 12));
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Milestone 1 name").fill("Build prototype");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByRole("button", { name: /review, sign & confirm/i }).click();
  await expect(page.getByText(/campaign metadata verified against the factory and escrow/i)).toBeVisible({ timeout: 20_000 });

  const count = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignCount" });
  const escrow = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [count - 1n] });
  const accounts = await client.request({ method: "eth_accounts" });
  const contributor = String(accounts[1]);
  await send(page, { from: contributor, to: escrow, data: encodeFunctionData({ abi: fundFlowEscrowAbi, functionName: "contribute" }), value: `0x${parseEther("1").toString(16)}` });
  await localRpc("evm_increaseTime", [43_201]);
  await localRpc("evm_mine");
  await send(page, { from: contributor, to: escrow, data: encodeFunctionData({ abi: fundFlowEscrowAbi, functionName: "finalizeFunding" }) });

  await page.goto(`/campaigns/${escrow}`);
  await expect(page.getByRole("heading", { name: "Campaign details" })).toBeVisible();
  await page.getByLabel("Choose evidence file").setInputFiles({ name: "milestone.txt", mimeType: "text/plain", buffer: Buffer.from("FundFlow milestone evidence bytes") });
  await page.getByRole("button", { name: /authenticate, upload and hash file/i }).click();
  await expect(page.getByText(/file stored locally and its sha-256 digest is ready/i)).toBeVisible({ timeout: 20_000 });
  const digest = await page.getByLabel("Evidence SHA-256 hash").inputValue();
  expect(digest).toMatch(/^0x[0-9a-f]{64}$/i);
  await page.getByRole("button", { name: /submit evidence on-chain/i }).click();
  await expect(page.getByText(/transaction confirmed in block/i)).toBeVisible({ timeout: 20_000 });

  await page.goto(`/verify?campaign=${escrow}&milestone=0`);
  await page.getByRole("button", { name: /load on-chain commitment/i }).click();
  await expect(page.getByText(/on-chain commitment loaded. a matching locally stored file is available/i)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel("Committed SHA-256 hash")).toHaveValue(digest);
  const downloadUrl = await page.getByRole("link", { name: "Download committed evidence file" }).getAttribute("href");
  expect(downloadUrl).toBeTruthy();
  const retrievedFile = await page.request.get(downloadUrl!);
  expect(retrievedFile.status()).toBe(200);
  expect(await retrievedFile.body()).toEqual(Buffer.from("FundFlow milestone evidence bytes"));
  await page.getByLabel("Choose candidate evidence file").setInputFiles({ name: "milestone.txt", mimeType: "text/plain", buffer: Buffer.from("FundFlow milestone evidence bytes") });
  await expect(page.getByText("MATCH", { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("evidence-verification.png"), fullPage: true });
  await page.getByLabel("Choose candidate evidence file").setInputFiles({ name: "modified.txt", mimeType: "text/plain", buffer: Buffer.from("modified") });
  await expect(page.getByText("NO MATCH", { exact: true })).toBeVisible();

  await page.goto(`/campaigns/${escrow}`);
  await selectLocalAccount(page, 1);
  await expect(page.getByRole("button", { name: /0x7099/i })).toBeVisible();
  const votingWeight = await client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "contributionOf", args: [contributor as `0x${string}`] });
  expect(votingWeight).toBe(parseEther("1"));
  await page.getByRole("button", { name: "Approve milestone" }).click();
  await expect.poll(() => client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "hasVoted", args: [0n, 1, contributor as `0x${string}`] }), { timeout: 15_000 }).toBe(true);
  await expect.poll(() => client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "state" })).toBe(3);
  await expect(page.getByText(/100% allocation · Approved/i)).toBeVisible({ timeout: 10_000 });
  await selectLocalAccount(page, 0);
  await expect(page.getByRole("button", { name: /0xf39f/i })).toBeVisible();
  await page.getByRole("button", { name: "Withdraw approved funds" }).click();
  await expect.poll(() => client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "creatorClaimable" }), { timeout: 15_000 }).toBe(0n);
});
