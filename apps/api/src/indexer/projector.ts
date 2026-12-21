import type { PrismaClient } from "../generated/prisma/client.js";
import { keccak256, toBytes } from "viem";
import { canonicalizeJson } from "@fundflow/shared";

type EventRow = {
  id: string; blockNumber: bigint; logIndex: number; transactionHash: string;
  contractAddress: string; eventName: string; payloadJson: string;
};
type MilestoneProjection = {
  id: string; campaignAddress: string; number: number; title: string; allocationBps: number;
  allocationWei: string; state: string; attempt: number; nextSubmitBy: bigint | null;
  evidenceHash: string | null; evidenceRef: string | null; yesWeightWei: string;
  noWeightWei: string; participationWei: string;
};
type CampaignProjection = {
  address: string; deploymentId: string; creator: string; title: string; description: string;
  category: string; metadataHash: string; goalWei: string; totalRaisedWei: string;
  releasedWei: string; refundableWei: string; deadline: bigint; status: string;
  currentMilestone: number; createdBlock: bigint; updatedBlock: bigint;
  milestones: MilestoneProjection[];
};
type Metadata = { title?: string; description?: string; category?: string; milestones?: { title?: string; allocationBps?: number }[]; _creator?: string; _publishedAddress?: string };
const bigint = (value: unknown, fallback = 0n) => {
  try { return typeof value === "bigint" ? value : BigInt(String(value)); } catch { return fallback; }
};
const str = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const bool = (value: unknown) => value === true || value === "true";
const hashKey = (address: string, milestone: number) => `${address.toLowerCase()}:${milestone}`;

/** Fold canonical logs into a disposable read model. All money stays exact decimal wei. */
export function foldCampaignEvents(
  deploymentId: string,
  rows: EventRow[],
  metadataByHash: Map<string, Metadata> = new Map(),
) {
  const campaigns = new Map<string, CampaignProjection>();
  const votes: { id: string; campaignAddress: string; walletAddress: string; milestoneNumber: number; attempt: number; support: boolean; weightWei: string; transactionHash: string; logIndex: number; blockNumber: bigint }[] = [];
  const contributions: { id: string; campaignAddress: string; walletAddress: string; amountWei: string; transactionHash: string; logIndex: number; blockNumber: bigint }[] = [];
  const refundClaims: { id: string; campaignAddress: string; walletAddress: string; amountWei: string; transactionHash: string; logIndex: number; blockNumber: bigint }[] = [];
  const attempts = new Map<string, number>();

  for (const row of rows) {
    const p = JSON.parse(row.payloadJson) as Record<string, unknown>;
    const eventAddress = row.contractAddress.toLowerCase();
    if (row.eventName === "CampaignCreated") {
      const address = str(p.escrow).toLowerCase();
      if (!/^0x[0-9a-f]{40}$/.test(address) || campaigns.has(address)) continue;
      const metadataHash = str(p.metadataHash).toLowerCase();
      const chainSchedule = metadataByHash.get(metadataHash);
      const campaignMetadata = metadataByHash.get(`${metadataHash}:${str(p.creator).toLowerCase()}:${address}`);
      const metadataMatches = campaignMetadata?._creator?.toLowerCase() === str(p.creator).toLowerCase() && campaignMetadata._publishedAddress?.toLowerCase() === address;
      // The milestone schedule is independently read from escrow storage; only use title/description when the matching draft is verified and published for this exact address.
      const metadata = metadataMatches
        ? { ...chainSchedule, ...campaignMetadata }
        : { milestones: chainSchedule?.milestones ?? campaignMetadata?.milestones };
      const schedule = Array.isArray(metadata.milestones) ? metadata.milestones : [];
      const campaign: CampaignProjection = {
        address, deploymentId, creator: str(p.creator).toLowerCase(),
        title: str(metadata.title, `Campaign ${address.slice(0, 8)}`),
        description: str(metadata.description), category: str(metadata.category, "General"),
        metadataHash, goalWei: bigint(p.goal).toString(), totalRaisedWei: "0", releasedWei: "0",
        refundableWei: "0", deadline: bigint(p.deadline), status: "Funding", currentMilestone: 0,
        createdBlock: row.blockNumber, updatedBlock: row.blockNumber,
        milestones: schedule.map((item, i) => ({
          id: `${address}:${i}`, campaignAddress: address, number: i,
          title: str(item.title, `Milestone ${i + 1}`), allocationBps: Number(item.allocationBps ?? 0),
          allocationWei: "0", state: "Waiting", attempt: 0, nextSubmitBy: null,
          evidenceHash: null, evidenceRef: null, yesWeightWei: "0", noWeightWei: "0", participationWei: "0",
        })),
      };
      campaigns.set(address, campaign);
      continue;
    }

    const campaign = campaigns.get(eventAddress);
    if (!campaign) continue;
    campaign.updatedBlock = row.blockNumber;
    const milestoneNumber = Number(bigint(p.milestone, -1n));
    const milestone = campaign.milestones[milestoneNumber];
    switch (row.eventName) {
      case "ContributionReceived": {
        const amount = bigint(p.amount);
        contributions.push({ id: row.id, campaignAddress: eventAddress, walletAddress: str(p.contributor).toLowerCase(), amountWei: amount.toString(), transactionHash: row.transactionHash, logIndex: row.logIndex, blockNumber: row.blockNumber });
        campaign.totalRaisedWei = bigint(p.totalRaised, BigInt(campaign.totalRaisedWei) + amount).toString();
        break;
      }
      case "FundingFinalized":
        campaign.status = bool(p.successful) ? "Active" : "Halted";
        if (!bool(p.successful)) campaign.refundableWei = campaign.totalRaisedWei;
        if (bool(p.successful) && campaign.milestones.length) {
          let allocated = 0n;
          for (const m of campaign.milestones) {
            const amount = m.number === campaign.milestones.length - 1
              ? BigInt(campaign.totalRaisedWei) - allocated
              : BigInt(campaign.totalRaisedWei) * BigInt(m.allocationBps) / 10_000n;
            m.allocationWei = amount.toString(); allocated += amount;
          }
        }
        break;
      case "CampaignCancelled": campaign.status = "Cancelled"; break;
      case "EvidenceSubmitted":
        if (milestone) {
          milestone.state = "Submitted"; milestone.attempt = Number(bigint(p.attempt, BigInt(milestone.attempt + 1)));
          milestone.evidenceHash = str(p.evidenceHash).toLowerCase(); milestone.evidenceRef = str(p.evidenceReference);
          milestone.yesWeightWei = "0"; milestone.noWeightWei = "0"; milestone.participationWei = "0";
          attempts.set(hashKey(eventAddress, milestoneNumber), milestone.attempt);
        }
        break;
      case "VoteCast": {
        const attempt = attempts.get(hashKey(eventAddress, milestoneNumber)) ?? milestone?.attempt ?? 1;
        const support = bool(p.approve);
        votes.push({ id: row.id, campaignAddress: eventAddress, walletAddress: str(p.voter).toLowerCase(), milestoneNumber, attempt, support, weightWei: bigint(p.weight).toString(), transactionHash: row.transactionHash, logIndex: row.logIndex, blockNumber: row.blockNumber });
        if (milestone) {
          const weight = bigint(p.weight);
          milestone.participationWei = (BigInt(milestone.participationWei) + weight).toString();
          if (support) milestone.yesWeightWei = (BigInt(milestone.yesWeightWei) + weight).toString();
          else milestone.noWeightWei = (BigInt(milestone.noWeightWei) + weight).toString();
        }
        break;
      }
      case "MilestoneResolved":
        if (milestone) {
          milestone.state = bool(p.approved) ? "Approved" : "Failed";
          milestone.yesWeightWei = bigint(p.yesWeight).toString(); milestone.noWeightWei = bigint(p.noWeight).toString();
          milestone.participationWei = bigint(p.participationWeight).toString();
          if (bool(p.approved)) campaign.currentMilestone = Math.max(campaign.currentMilestone, milestoneNumber + 1);
        }
        break;
      case "CreatorWithdrawal":
        campaign.releasedWei = (BigInt(campaign.releasedWei) + bigint(p.amount)).toString();
        break;
      case "RefundClaimed":
        refundClaims.push({ id: row.id, campaignAddress: eventAddress, walletAddress: str(p.contributor).toLowerCase(), amountWei: bigint(p.amount).toString(), transactionHash: row.transactionHash, logIndex: row.logIndex, blockNumber: row.blockNumber });
        break;
      case "CampaignHalted": campaign.status = "Halted"; campaign.refundableWei = bigint(p.refundPool).toString(); break;
      case "CampaignCompleted": campaign.status = "Completed"; break;
      default: break;
    }
  }
  return { campaigns: [...campaigns.values()], contributions, votes, refundClaims };
}

/** Rebuild all display tables for a deployment from its canonical raw event log. */
export async function rebuildProjections(db: PrismaClient, deploymentId: string, onChainMetadata: Map<string, Metadata> = new Map()) {
  const [rows, drafts] = await Promise.all([
    db.chainEvent.findMany({ where: { deploymentId }, orderBy: [{ blockNumber: "asc" }, { logIndex: "asc" }] }),
    db.campaignDraft.findMany({ select: { metadataHash: true, payloadJson: true, creator: true, publishedAddress: true } }),
  ]);
  const metadata = new Map<string, Metadata>();
  for (const draft of drafts) {
    try {
      const payload = JSON.parse(draft.payloadJson) as Metadata;
      if (draft.publishedAddress && keccak256(toBytes(canonicalizeJson(payload))).toLowerCase() === draft.metadataHash.toLowerCase()) {
        const key = `${draft.metadataHash.toLowerCase()}:${draft.creator.toLowerCase()}:${draft.publishedAddress.toLowerCase()}`;
        metadata.set(key, { ...payload, _creator: draft.creator, _publishedAddress: draft.publishedAddress });
      }
    } catch { /* A damaged off-chain draft is omitted from the projection. */ }
  }
  for (const [hash, chainData] of onChainMetadata) metadata.set(hash.toLowerCase(), { ...metadata.get(hash.toLowerCase()), ...chainData });
  const projection = foldCampaignEvents(deploymentId, rows, metadata);
  await db.$transaction(async (tx) => {
    await tx.vote.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.contribution.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.refundClaim.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.milestone.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.campaign.deleteMany({ where: { deploymentId } });
    for (const campaign of projection.campaigns) {
      const { milestones, ...data } = campaign;
      await tx.campaign.create({ data });
      if (milestones.length) await tx.milestone.createMany({ data: milestones });
    }
    if (projection.contributions.length) await tx.contribution.createMany({ data: projection.contributions });
    if (projection.votes.length) await tx.vote.createMany({ data: projection.votes });
    if (projection.refundClaims.length) await tx.refundClaim.createMany({ data: projection.refundClaims });
  });
  return { campaigns: projection.campaigns.length, contributions: projection.contributions.length, votes: projection.votes.length, refunds: projection.refundClaims.length };
}
