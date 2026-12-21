import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

test("projection API exposes rebuildable campaigns, exact wei strings and indexed activity", async ({ request }) => {
  execFileSync("npm", ["run", "index:scan"], { cwd: resolve(process.cwd(), "../.."), stdio: "pipe" });
  const statusResponse = await request.get("http://127.0.0.1:3001/api/indexer/status");
  expect(statusResponse.ok()).toBeTruthy();
  const status = await statusResponse.json() as { indexed: boolean; indexedThrough: string; chainTip: string; staleBlocks: string };
  expect(status.indexed).toBe(true);
  expect(status.indexedThrough).toMatch(/^\d+$/);
  expect(status.chainTip).toMatch(/^\d+$/);
  expect(status.staleBlocks).toMatch(/^\d+$/);

  const campaignsResponse = await request.get("http://127.0.0.1:3001/api/campaigns?limit=5");
  expect(campaignsResponse.ok()).toBeTruthy();
  const body = await campaignsResponse.json() as { source: string; campaigns: { address: string; goalWei: string; totalRaisedWei: string; milestones: { allocationWei: string }[] }[] };
  expect(body.source).toBe("rebuildable-chain-projection");
  expect(body.campaigns.length).toBeGreaterThan(0);
  const campaign = body.campaigns[0];
  expect(campaign.goalWei).toMatch(/^\d+$/);
  expect(campaign.totalRaisedWei).toMatch(/^\d+$/);
  expect(campaign.milestones.every((milestone) => /^\d+$/.test(milestone.allocationWei))).toBe(true);

  const activityResponse = await request.get(`http://127.0.0.1:3001/api/campaigns/${campaign.address}/activity`);
  expect(activityResponse.ok()).toBeTruthy();
  const activity = await activityResponse.json() as { source: string; events: { eventName: string; blockNumber: string }[] };
  expect(activity.source).toBe("rebuildable-chain-projection");
  expect(activity.events.length).toBeGreaterThan(0);
  expect(activity.events.every((event) => /^\d+$/.test(event.blockNumber))).toBe(true);
});
