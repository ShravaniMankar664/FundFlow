import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createPublicClient, defineChain, http } from "viem";
import { campaignFactoryAbi, fundFlowEscrowAbi, localDeployment } from "@fundflow/contract-interface";
import { connectLocalWallet } from "./local-wallet.js";

const chain = defineChain({ id: 31337, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain, transport: http() });
const output = resolve(process.cwd(), "../../presentation/screenshots");

test("capture genuine local application screens", async ({ page }) => {
  await mkdir(output, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /fund ideas.*build the future/i })).toBeVisible();
  await expect(page.locator(".flow-webgl canvas")).toBeVisible({ timeout: 10_000 });
  await page.screenshot({ path: resolve(output, "01-landing.png"), fullPage: true });

  await page.goto("/campaigns");
  await expect(page.getByRole("heading", { name: /explore campaigns/i })).toBeVisible();
  await expect(page.locator(".campaign-card").first().or(page.locator(".explorer-empty"))).toBeVisible({ timeout: 15_000 });
  await page.screenshot({ path: resolve(output, "02-campaign-explorer.png"), fullPage: true });

  await page.goto("/campaigns/new");
  await page.getByLabel("Campaign title").fill("A community garden for the neighbourhood");
  await page.getByLabel("Description").fill("Create a shared growing space with transparent funding and reviewed delivery milestones.");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Goal in ETH").fill("0.2");
  await page.getByLabel("Funding deadline").fill(new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 16));
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByRole("heading", { name: /define milestones/i })).toBeVisible();
  await page.screenshot({ path: resolve(output, "11-campaign-milestones.png"), fullPage: true });
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await expect(page.getByRole("dialog", { name: /connect a wallet/i })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: resolve(output, "08-wallet-modal.png"), fullPage: false });
  await page.getByRole("button", { name: /close wallet dialog/i }).click();
  await page.screenshot({ path: resolve(output, "03-campaign-creation.png"), fullPage: true });
  await connectLocalWallet(page);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await page.getByRole("button", { name: /injected|metamask/i }).click();
  await expect(page.getByText(/0xf39f/i).first()).toBeVisible();
  await page.evaluate(() => { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; window.scrollTo(0, 0); });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.waitForTimeout(150);
  await page.screenshot({ path: resolve(output, "04-wallet-connected.png"), fullPage: false });

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.locator(".dashboard-stats article strong").first()).toBeVisible();
  await page.screenshot({ path: resolve(output, "05-wallet-dashboard.png"), fullPage: true });

  const count = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignCount" });
  if (count > 0n) {
    let address: `0x${string}` | undefined;
    for (let index = count - 1n; index >= 0n; index--) {
      const candidate = await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [index] });
      const state = await client.readContract({ address: candidate, abi: fundFlowEscrowAbi, functionName: "state" });
      if (Number(state) === 3) { address = candidate; break; }
    }
    address ??= await client.readContract({ address: localDeployment.factoryAddress, abi: campaignFactoryAbi, functionName: "campaignAt", args: [count - 1n] });
    const activityLoaded = page.waitForResponse((response) => response.url().includes(`/api/campaigns/${address}/activity`));
    const metadataLoaded = page.waitForResponse((response) => response.url().includes(`/api/${address}/metadata`));
    await page.goto(`/campaigns/${address}`);
    await expect(page.getByRole("heading", { name: /campaign/i }).first()).toBeVisible();
    await metadataLoaded;
    await expect(page.getByText("Checking published metadata against the escrow…")).toHaveCount(0);
    await activityLoaded;
    await expect(page.getByText("Loading indexed campaign activity…")).toHaveCount(0);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: resolve(output, "06-campaign-detail.png"), fullPage: true });
  }

  await page.goto("/verify");
  await expect(page.getByRole("heading", { name: "Verify evidence" })).toBeVisible();
  await page.screenshot({ path: resolve(output, "07-evidence-verification.png"), fullPage: true });
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: /understand the journey/i })).toBeVisible();
  await expect(page.locator(".learning-cards .learning-card")).toHaveCount(6);
  await page.screenshot({ path: resolve(output, "09-learning-path.png"), fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Toggle navigation" })).toBeVisible();
  await page.screenshot({ path: resolve(output, "10-mobile-landing.png"), fullPage: true });

});
