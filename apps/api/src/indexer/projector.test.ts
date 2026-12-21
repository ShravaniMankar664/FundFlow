import { describe, expect, it } from "vitest";
import { foldCampaignEvents } from "./projector.js";

describe("canonical event projection replay", () => {
  it("rebuilds funding, exact allocations, retry votes and claims from logs", () => {
    const factory = "0xfactory";
    const escrow = `0x${"a".repeat(40)}`;
    const maker = `0x${"1".repeat(40)}`;
    const backer = `0x${"2".repeat(40)}`;
    const hash = `0x${"b".repeat(64)}`;
    const rows = [
      { id: "create", blockNumber: 1n, logIndex: 0, transactionHash: "0x01", contractAddress: factory, eventName: "CampaignCreated", payloadJson: JSON.stringify({ escrow, creator: maker, goal: "10", deadline: "2000", metadataHash: hash }) },
      { id: "fund", blockNumber: 2n, logIndex: 0, transactionHash: "0x02", contractAddress: escrow, eventName: "ContributionReceived", payloadJson: JSON.stringify({ contributor: backer, amount: "11", totalRaised: "11" }) },
      { id: "finalize", blockNumber: 3n, logIndex: 0, transactionHash: "0x03", contractAddress: escrow, eventName: "FundingFinalized", payloadJson: JSON.stringify({ successful: true, totalRaised: "11" }) },
      { id: "e1", blockNumber: 4n, logIndex: 0, transactionHash: "0x04", contractAddress: escrow, eventName: "EvidenceSubmitted", payloadJson: JSON.stringify({ milestone: "0", evidenceHash: hash, evidenceReference: "/e1", attempt: 1 }) },
      { id: "v1", blockNumber: 5n, logIndex: 0, transactionHash: "0x05", contractAddress: escrow, eventName: "VoteCast", payloadJson: JSON.stringify({ milestone: "0", voter: backer, approve: true, weight: "11" }) },
      { id: "r1", blockNumber: 6n, logIndex: 0, transactionHash: "0x06", contractAddress: escrow, eventName: "MilestoneResolved", payloadJson: JSON.stringify({ milestone: "0", approved: false, yesWeight: "11", noWeight: "0", participationWeight: "11" }) },
      { id: "e2", blockNumber: 7n, logIndex: 0, transactionHash: "0x07", contractAddress: escrow, eventName: "EvidenceSubmitted", payloadJson: JSON.stringify({ milestone: "0", evidenceHash: hash, evidenceReference: "/e2", attempt: 2 }) },
      { id: "v2", blockNumber: 8n, logIndex: 0, transactionHash: "0x08", contractAddress: escrow, eventName: "VoteCast", payloadJson: JSON.stringify({ milestone: "0", voter: backer, approve: true, weight: "11" }) },
      { id: "r2", blockNumber: 9n, logIndex: 0, transactionHash: "0x09", contractAddress: escrow, eventName: "MilestoneResolved", payloadJson: JSON.stringify({ milestone: "0", approved: true, yesWeight: "11", noWeight: "0", participationWeight: "11" }) },
      { id: "withdraw", blockNumber: 10n, logIndex: 0, transactionHash: "0x0a", contractAddress: escrow, eventName: "CreatorWithdrawal", payloadJson: JSON.stringify({ creator: maker, amount: "3" }) },
      { id: "halt", blockNumber: 11n, logIndex: 0, transactionHash: "0x0b", contractAddress: escrow, eventName: "CampaignHalted", payloadJson: JSON.stringify({ milestone: "1", refundPool: "8" }) },
      { id: "refund", blockNumber: 12n, logIndex: 0, transactionHash: "0x0c", contractAddress: escrow, eventName: "RefundClaimed", payloadJson: JSON.stringify({ contributor: backer, amount: "8" }) },
    ];
    const result = foldCampaignEvents("deployment", rows, new Map([[`${hash}:${maker}:${escrow}`, { title: "Test", description: "A test campaign description", category: "General", _creator: maker, _publishedAddress: escrow, milestones: [{ title: "Build", allocationBps: 3333 }, { title: "Launch", allocationBps: 6667 }] }]]));
    expect(result.campaigns).toHaveLength(1);
    const campaign = result.campaigns[0];
    expect(campaign.totalRaisedWei).toBe("11");
    expect(campaign.releasedWei).toBe("3");
    expect(campaign.refundableWei).toBe("8");
    expect(campaign.status).toBe("Halted");
    expect(campaign.milestones.map((m) => m.allocationWei)).toEqual(["3", "8"]);
    expect(campaign.currentMilestone).toBe(1);
    expect(result.votes.map((vote) => vote.attempt)).toEqual([1, 2]);
    expect(result.refundClaims[0].amountWei).toBe("8");
    expect(result.contributions[0].amountWei).toBe("11");
  });
});
