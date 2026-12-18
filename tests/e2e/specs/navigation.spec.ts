import { expect, test } from "@playwright/test";

test("landing page explains FundFlow and offers the two primary actions", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /big ideas deserve/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /explore campaigns/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /create a campaign/i })).toBeVisible();
  await expect(page.getByText(/local development demo · no real funds/i)).toBeVisible();
});

test("campaign creation starts with information and never sends a transaction automatically", async ({ page }) => {
  await page.goto("/campaigns/new");
  await expect(page.getByRole("heading", { name: "Create a campaign" })).toBeVisible();
  await expect(page.getByText(/step 1 of 6/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /continue/i })).toBeDisabled();
});

test("explorer shows an explicit chain state instead of invented campaign statistics", async ({ page }) => {
  await page.goto("/campaigns");
  await expect(page.getByRole("heading", { name: "Explore campaigns" })).toBeVisible();
  await expect(page.getByText(/local chain unavailable|no campaigns on this chain yet|reading campaigns from the local blockchain/i).or(page.locator(".campaign-card").first())).toBeVisible();
});

test("detail route handles an address with no escrow contract", async ({ page }) => {
  await page.goto("/campaigns/0x0000000000000000000000000000000000000001");
  await expect(page.getByRole("heading", { name: /campaign unavailable/i })).toBeVisible();
  await expect(page.getByText(/could not read this address from the local chain/i)).toBeVisible();
});

test("mobile navigation stays available at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Toggle navigation" });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.getByRole("link", { name: "Explore" })).toBeVisible();
});

test("evidence verifier matches the selected file bytes and explains hash limits", async ({ page }) => {
  await page.goto("/verify");
  await page.getByLabel("Committed SHA-256 hash").fill("0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  await page.getByLabel("Choose candidate evidence file").setInputFiles({ name: "evidence.txt", mimeType: "text/plain", buffer: Buffer.from("abc") });
  await expect(page.getByRole("status").getByText("MATCH")).toBeVisible();
  await expect(page.getByText(/does not prove the file is truthful/i)).toBeVisible();
});
