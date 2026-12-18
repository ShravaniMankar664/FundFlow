import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createPublicClient, defineChain, http } from "viem";
import { campaignFactoryAbi, localDeployment } from "@fundflow/contract-interface";
import { connectLocalWallet } from "./local-wallet.js";

const chain = defineChain({ id: 31337, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain, transport: http() });
const output = resolve(process.cwd(), "../../presentation/screenshots");

test("capture genuine local application screens", async ({ page }) => {
  await mkdir(output, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /big ideas deserve/i })).toBeVisible();
  await expect(page.locator(".flow-webgl canvas")).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: resolve(output, "01-landing.png"), fullPage: true });

  await page.goto("/campaigns");
  await expect(page.getByRole("heading", { name: /explore campaigns/i })).toBeVisible();
  await page.screenshot({ path: resolve(output, "02-campaign-explorer.png"), fullPage: true });

  await page.goto("/campaigns/new");
  await page.screenshot({ path: resolve(output, "03-campaign-creation.png"), fullPage: true });
  await connectLocalWallet(page);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await expect(page.getByText(/0xf39f/i)).toBeVisible();
  await page.screenshot({ path: resolve(output, "04-wallet-connected.png"), fullPage: true });

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.screenshot({ path: resolve(output, "05-wallet-dashboard.png"), fullPage: true });

  const count = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignCount" });
  if (count > 0n) {
    const address = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [count - 1n] });
    await page.goto(`/campaigns/${address}`);
    await expect(page.getByRole("heading", { name: /campaign/i }).first()).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: resolve(output, "06-campaign-detail.png"), fullPage: false });
  }

  await page.goto("/verify");
  await expect(page.getByRole("heading", { name: /verify evidence/i })).toBeVisible();
  await page.screenshot({ path: resolve(output, "07-evidence-verification.png"), fullPage: true });
});
