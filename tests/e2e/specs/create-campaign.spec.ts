import { expect, test } from "@playwright/test";
import { connectLocalWallet } from "./local-wallet.js";
import { createPublicClient, defineChain, http } from "viem";
import { campaignFactoryAbi, localDeployment } from "@fundflow/contract-interface";

const localChain = defineChain({ id: 31337, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain: localChain, transport: http() });

function localDateTimeAfter(hours: number, baseTime = Date.now()) {
  const date = new Date(baseTime + hours * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

test("creates a campaign with the connected local account and waits for its receipt", async ({ page }) => {
  await connectLocalWallet(page);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await page.getByRole("button", { name: /injected|metamask/i }).click();
  await expect(page.getByText(/0xf39f/i).first()).toBeVisible();

  await page.getByLabel("Campaign title").fill("Local demo campaign");
  await page.getByLabel("Description").fill("A local chain campaign for an end-to-end FundFlow transaction test.");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Goal in ETH").fill("1");
  const latestBlock = await client.getBlock({ blockTag: "latest" });
  // Hardhat can retain a next-block timestamp beyond its latest mined block.
  // Keep the requested deadline comfortably beyond both clocks for this test.
  await page.getByLabel("Funding deadline").fill(localDateTimeAfter(48, Math.max(Date.now(), Number(latestBlock.timestamp) * 1000)));
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Milestone 1 name").fill("Prototype");
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByText("Allocation total")).toBeVisible();
  await expect(page.getByText("100.00%")).toBeVisible();
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByRole("heading", { name: /review your campaign/i })).toBeVisible();
  await expect(page.getByText("Local demo campaign", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByText(/wallet confirmation/i)).toBeVisible();
  await page.getByRole("button", { name: /review, sign & confirm/i }).click();
  await expect(page.getByText(/confirmed in block/i)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/campaign metadata verified against the factory and escrow/i)).toBeVisible({ timeout: 20_000 });
  const count = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignCount" });
  const escrow = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [count - 1n] });
  await page.goto(`/campaigns/${escrow}`);
  await expect(page.getByText(/metadata verified on-chain/i)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("heading", { name: "Local demo campaign" })).toBeVisible();
});
