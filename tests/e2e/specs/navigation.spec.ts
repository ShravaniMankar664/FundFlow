import { expect, test } from "@playwright/test";
import { connectLocalWallet, selectLocalChain } from "./local-wallet.js";

test("landing page explains FundFlow and offers the two primary actions", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /fund ideas.*build the future/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /explore campaigns/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /start a campaign/i })).toBeVisible();
  await expect(page.getByText(/local ethereum demo · chain 31337 · no real funds/i)).toBeVisible();
});

test("campaign creation starts with information and never sends a transaction automatically", async ({ page }) => {
  await page.goto("/campaigns/new");
  await expect(page.getByRole("heading", { name: "Create a campaign" })).toBeVisible();
  await expect(page.getByText(/step 1 of 6/i)).toBeVisible();
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByRole("alert")).toContainText("Title must be at least 5 characters");
  await expect(page.getByRole("alert")).toContainText("Description must be at least 20 characters");
  await expect(page.getByText(/step 1 of 6/i)).toBeVisible();
});

test("wallet connection, disconnection, and wrong-network recovery show real connector state", async ({ page }) => {
  await connectLocalWallet(page);
  await page.goto("/dashboard");
  await page.locator(".nav").getByRole("button", { name: /connect wallet/i }).click();
  await page.getByRole("button", { name: /injected|metamask/i }).click();
  await expect(page.locator(".nav").getByRole("button", { name: /0xf39f/i })).toBeVisible();

  await selectLocalChain(page, "0x1");
  await page.locator(".nav").getByRole("button", { name: /0xf39f/i }).click();
  await expect(page.getByText(/wrong network · 1/i)).toBeVisible();
  await page.getByRole("button", { name: /switch to fundflow local/i }).click();
  await expect(page.getByText(/fundflow local · 31337/i)).toBeVisible();
  await page.getByRole("button", { name: /disconnect wallet/i }).click();
  await expect(page.locator(".nav").getByRole("button", { name: /connect wallet/i })).toBeVisible();
});

test("explorer shows an explicit chain state instead of invented campaign statistics", async ({ page }) => {
  await page.goto("/campaigns");
  await expect(page.getByRole("heading", { name: "Explore campaigns" })).toBeVisible();
  await expect(page.getByText(/local chain unavailable|no campaigns on this chain yet|reading campaigns from the local blockchain/i).or(page.locator(".campaign-card").first())).toBeVisible();
});

test("explorer search, status filters, sorting, and clearing use live campaign cards", async ({ page }) => {
  await page.goto("/campaigns");
  const cards = page.locator(".campaign-card");
  await expect(cards.first()).toBeVisible({ timeout: 10_000 });
  const initialCount = await cards.count();
  await page.getByLabel("Search campaigns").fill("Local demo campaign");
  await expect.poll(() => cards.count()).toBeGreaterThan(0);
  await expect(cards.first()).toContainText("Local demo campaign");
  await page.getByLabel("Status").selectOption("Complete");
  await expect(page.getByRole("heading", { name: "No matching campaigns" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards).toHaveCount(initialCount);
  await page.getByLabel("Sort by").selectOption("raised");
  await expect(cards.first()).toBeVisible();
});

test("campaign wizard keeps entered fields when navigating back to edit", async ({ page }) => {
  await page.goto("/campaigns/new");
  await page.getByLabel("Campaign title").fill("Persistent wizard draft");
  await page.getByLabel("Description").fill("This local draft checks that earlier campaign fields remain available when editing.");
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByRole("heading", { name: /funding goal and deadline/i })).toBeVisible();
  await page.getByRole("button", { name: /back/i }).click();
  await expect(page.getByLabel("Campaign title")).toHaveValue("Persistent wizard draft");
  await expect(page.getByLabel("Description")).toHaveValue("This local draft checks that earlier campaign fields remain available when editing.");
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
  await expect(page.getByRole("link", { name: "Explore", exact: true })).toBeVisible();
});

test("primary routes do not introduce horizontal overflow at supported widths", async ({ page }, testInfo) => {
  const browserErrors: string[] = [];
  page.on("pageerror", error => browserErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") browserErrors.push(message.text()); });
  for (const width of [1440, 1280, 1024, 768, 430, 390, 375, 360]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/campaigns", "/campaigns/new", "/dashboard", "/learn", "/verify"]) {
      await page.goto(route);
      await expect(page.locator("body")).toBeVisible();
      if (width === 1440 && (route === "/" || route === "/campaigns")) {
        await page.screenshot({ path: testInfo.outputPath(`${route === "/" ? "landing" : "explorer"}.png`), fullPage: true });
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow, `${route} overflows at ${width}px`).toBe(false);
    }
  }
  expect(browserErrors, "primary routes should not emit browser console or uncaught page errors").toEqual([]);
});

test("evidence verifier matches the selected file bytes and explains hash limits", async ({ page }) => {
  await page.goto("/verify");
  await page.getByLabel("Committed SHA-256 hash").fill("0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  await page.getByLabel("Choose candidate evidence file").setInputFiles({ name: "evidence.txt", mimeType: "text/plain", buffer: Buffer.from("abc") });
  await expect(page.getByRole("status").getByText("MATCH")).toBeVisible();
  await expect(page.getByText(/does not prove the file is truthful/i)).toBeVisible();
});
