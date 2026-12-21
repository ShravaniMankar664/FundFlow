import { Router } from "express";
import { z } from "zod";
import { createPublicClient, defineChain, http, keccak256, toBytes } from "viem";
import { localDeployment } from "@fundflow/contract-interface";
import { canonicalizeJson } from "@fundflow/shared";
import { database } from "../db.js";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(["Funding", "Active", "Halted", "Completed", "Cancelled"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
const addressSchema = /^0x[a-fA-F0-9]{40}$/;
const chain = defineChain({ id: localDeployment.chainId, name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [process.env.LOCAL_CHAIN_RPC_URL ?? "http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain, transport: http(), cacheTime: 0 });
export const indexedCampaignRoutes = Router();

indexedCampaignRoutes.get("/indexer/status", async (_req, res) => {
  const deployment = await database.deployment.findUnique({ where: { id: localDeployment.deploymentId } });
  if (!deployment) return res.json({ indexed: false, chainId: String(localDeployment.chainId), factoryAddress: localDeployment.factoryAddress, message: "No local deployment history has been indexed yet." });
  try {
    const chainTip = await client.getBlockNumber();
    return res.json({
      indexed: true, chainId: deployment.chainId, factoryAddress: deployment.factoryAddress,
      indexedThrough: deployment.indexedThrough.toString(), indexedBlockHash: deployment.indexedBlockHash,
      chainTip: chainTip.toString(), staleBlocks: (chainTip - deployment.indexedThrough > 0n ? chainTip - deployment.indexedThrough : 0n).toString(),
      runId: deployment.runId,
    });
  } catch {
    return res.status(503).json({ indexed: true, chainId: deployment.chainId, indexedThrough: deployment.indexedThrough.toString(), error: "The configured local chain cannot be reached." });
  }
});

indexedCampaignRoutes.get("/campaigns", async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Campaign search parameters are invalid." });
  const { q, status, page, limit } = parsed.data;
  const where = {
    deploymentId: localDeployment.deploymentId,
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ title: { contains: q } }, { description: { contains: q } }, { creator: { contains: q } }] } : {}),
  };
  const [total, campaigns, deployment] = await Promise.all([
    database.campaign.count({ where }),
    database.campaign.findMany({ where, orderBy: [{ createdBlock: "desc" }, { address: "asc" }], skip: (page - 1) * limit, take: limit, include: { milestones: { orderBy: { number: "asc" } } } }),
    database.deployment.findUnique({ where: { id: localDeployment.deploymentId }, select: { indexedThrough: true, indexedBlockHash: true } }),
  ]);
  const drafts = await database.campaignDraft.findMany({ where: { publishedAddress: { in: campaigns.map((campaign) => campaign.address) } }, select: { publishedAddress: true, creator: true, metadataHash: true, payloadJson: true } });
  const verifiedMetadata = new Set(drafts.flatMap((draft) => {
    try {
      const payload = JSON.parse(draft.payloadJson);
      return draft.publishedAddress && keccak256(toBytes(canonicalizeJson(payload))).toLowerCase() === draft.metadataHash.toLowerCase()
        ? [`${draft.publishedAddress.toLowerCase()}:${draft.creator.toLowerCase()}:${draft.metadataHash.toLowerCase()}`]
        : [];
    } catch { return []; }
  }));
  return res.json({
    source: "rebuildable-chain-projection", indexedThrough: deployment?.indexedThrough.toString() ?? null,
    indexedBlockHash: deployment?.indexedBlockHash ?? null, page, limit, total,
    campaigns: campaigns.map(({ deploymentId: _deployment, ...campaign }) => ({ ...campaign, metadataVerified: verifiedMetadata.has(`${campaign.address.toLowerCase()}:${campaign.creator.toLowerCase()}:${campaign.metadataHash.toLowerCase()}`), deadline: campaign.deadline.toString(), createdBlock: campaign.createdBlock.toString(), updatedBlock: campaign.updatedBlock.toString(), milestones: campaign.milestones.map((item) => ({ ...item, nextSubmitBy: item.nextSubmitBy?.toString() ?? null })) })),
  });
});

indexedCampaignRoutes.get("/campaigns/:address/activity", async (req, res) => {
  const address = String(req.params.address);
  const pageResult = z.coerce.number().int().min(1).max(10_000).safeParse(req.query.page ?? 1);
  if (!addressSchema.test(address) || !pageResult.success) return res.status(400).json({ error: "Campaign address or page is invalid." });
  const normalized = address.toLowerCase();
  const campaign = await database.campaign.findFirst({ where: { address: normalized, deploymentId: localDeployment.deploymentId }, select: { address: true } });
  if (!campaign) return res.status(404).json({ error: "Campaign is not present in the indexed projection." });
  const limit = 50;
  const events = await database.chainEvent.findMany({ where: { deploymentId: localDeployment.deploymentId, OR: [{ contractAddress: normalized }, { contractAddress: localDeployment.factoryAddress.toLowerCase(), eventName: "CampaignCreated" }] }, orderBy: [{ blockNumber: "desc" }, { logIndex: "desc" }] });
  const campaignEvents = events.filter((event) => {
    if (event.contractAddress === normalized) return true;
    try {
      const payload = JSON.parse(event.payloadJson) as { escrow?: string };
      return event.eventName === "CampaignCreated" && payload.escrow?.toLowerCase() === normalized;
    } catch { return false; }
  });
  const total = campaignEvents.length;
  const pageEvents = campaignEvents.slice((pageResult.data - 1) * limit, pageResult.data * limit);
  return res.json({ source: "rebuildable-chain-projection", campaignAddress: normalized, page: pageResult.data, limit, total, events: pageEvents.map((event) => ({ id: event.id, transactionHash: event.transactionHash, logIndex: event.logIndex, blockNumber: event.blockNumber.toString(), blockHash: event.blockHash, eventName: event.eventName, payload: JSON.parse(event.payloadJson) })) });
});
