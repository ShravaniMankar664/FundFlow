import { Router } from "express";
import { createPublicClient, decodeEventLog, defineChain, getAddress, http, keccak256, toBytes } from "viem";
import { campaignFactoryAbi, fundFlowEscrowAbi, localDeployment } from "@fundflow/contract-interface";
import { canonicalizeJson } from "@fundflow/shared";
import { database } from "../db.js";
import { requireCsrf, requireSession } from "../auth.js";

const chain = defineChain({ id: Number(process.env.CHAIN_ID ?? 31337), name: "FundFlow Local", nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 }, rpcUrls: { default: { http: [process.env.LOCAL_CHAIN_RPC_URL ?? "http://127.0.0.1:8545"] } } });
const client = createPublicClient({ chain, transport: http() });
const addressSchema = /^0x[a-fA-F0-9]{40}$/;

/** Confirm this escrow was actually emitted by the configured factory. */
async function isFactoryCampaign(escrow: `0x${string}`) {
  const logs = await client.getLogs({ address: localDeployment.factoryAddress, fromBlock: BigInt(localDeployment.deploymentBlock), toBlock: "latest" });
  return logs.some((log) => {
    try {
      const decoded = decodeEventLog({ abi: campaignFactoryAbi, data: log.data, topics: [...log.topics] as [`0x${string}`, ...`0x${string}`[]], strict: false });
      return decoded.eventName === "CampaignCreated" && String(decoded.args.escrow).toLowerCase() === escrow.toLowerCase();
    } catch { return false; }
  });
}

export const campaignMetadataRoutes = Router();

campaignMetadataRoutes.post("/drafts/:id/publish", requireSession, requireCsrf, async (req, res) => {
  const id = String(req.params.id);
  const candidate = req.body?.escrowAddress;
  if (typeof candidate !== "string" || !addressSchema.test(candidate)) return res.status(400).json({ error: "A valid escrow address is required." });
  const escrow = getAddress(candidate);
  const draft = await database.campaignDraft.findFirst({ where: { id, creator: res.locals.walletAddress, expiresAt: { gt: new Date() } } });
  if (!draft) return res.status(404).json({ error: "Campaign draft is missing, expired, or belongs to another wallet." });

  try {
    const [creator, committedHash, isCampaign] = await Promise.all([
      client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "creator" }),
      client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "metadataHash" }),
      isFactoryCampaign(escrow),
    ]);
    const expectedHash = keccak256(toBytes(canonicalizeJson(JSON.parse(draft.payloadJson))));
    if (!isCampaign || creator.toLowerCase() !== draft.creator.toLowerCase() || committedHash.toLowerCase() !== draft.metadataHash.toLowerCase() || committedHash.toLowerCase() !== expectedHash.toLowerCase()) {
      return res.status(409).json({ verified: false, error: "Escrow creator, factory membership, or on-chain metadata commitment does not match this draft." });
    }
  } catch {
    return res.status(503).json({ verified: false, error: "Could not verify the campaign against the configured local chain." });
  }

  await database.campaignDraft.update({ where: { id: draft.id }, data: { publishedAddress: escrow.toLowerCase() } });
  return res.status(200).json({ verified: true, escrowAddress: escrow.toLowerCase(), metadataHash: draft.metadataHash });
});

campaignMetadataRoutes.get("/:address/metadata", async (req, res) => {
  const candidate = String(req.params.address);
  if (!addressSchema.test(candidate)) return res.status(400).json({ verified: false, error: "Campaign address is invalid." });
  const escrow = getAddress(candidate);
  const draft = await database.campaignDraft.findFirst({ where: { publishedAddress: escrow.toLowerCase() }, orderBy: { createdAt: "desc" } });
  if (!draft) return res.status(404).json({ verified: false, error: "No published metadata record exists for this campaign." });
  try {
    const [creator, committedHash, isCampaign] = await Promise.all([
      client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "creator" }),
      client.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "metadataHash" }),
      isFactoryCampaign(escrow),
    ]);
    const payload = JSON.parse(draft.payloadJson);
    const calculatedHash = keccak256(toBytes(canonicalizeJson(payload)));
    const verified = isCampaign && creator.toLowerCase() === draft.creator.toLowerCase() && committedHash.toLowerCase() === draft.metadataHash.toLowerCase() && calculatedHash.toLowerCase() === committedHash.toLowerCase();
    if (!verified) return res.status(409).json({ verified: false, error: "Published metadata does not match the current on-chain campaign commitment." });
    return res.json({ verified: true, escrowAddress: escrow.toLowerCase(), creator, metadataHash: committedHash, payload });
  } catch {
    return res.status(503).json({ verified: false, error: "Could not verify the campaign against the configured local chain." });
  }
});
