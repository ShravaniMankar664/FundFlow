import { expect, test } from "@playwright/test";
import { connectLocalWallet } from "./local-wallet.js";

function localDateTimeAfter(hours: number) {
  const date = new Date(Date.now() + hours * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

test("creates a campaign with the connected local account and waits for its receipt", async ({ page }) => {
  await connectLocalWallet(page);
  await page.goto("/campaigns/new");
  await page.getByRole("button", { name: /connect wallet/i }).click();
  await expect(page.getByText(/0xf39f/i)).toBeVisible();

  await page.getByLabel("Campaign title").fill("Local demo campaign");
  await page.getByLabel("Description").fill("A local chain campaign for an end-to-end FundFlow transaction test.");
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Goal in ETH").fill("1");
  await page.getByLabel("Funding deadline").fill(localDateTimeAfter(2));
  await page.getByRole("button", { name: /continue/i }).click();
  await page.getByLabel("Milestone 1 name").fill("Prototype");
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByText("Total: 10000 / 10,000")).toBeVisible();
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByText(/metadata hash:/i)).toBeVisible();
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByText(/wallet confirmation/i)).toBeVisible();
  await page.getByRole("button", { name: /review & confirm in wallet/i }).click();
  await expect(page.getByText(/confirmed in block/i)).toBeVisible({ timeout: 20_000 });
});
