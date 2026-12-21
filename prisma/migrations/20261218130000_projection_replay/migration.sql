ALTER TABLE "Vote" ADD COLUMN "attempt" INTEGER NOT NULL DEFAULT 1;

DROP INDEX "Vote_campaignAddress_milestoneNumber_walletAddress_key";
CREATE UNIQUE INDEX "Vote_campaignAddress_milestoneNumber_attempt_walletAddress_key"
ON "Vote"("campaignAddress", "milestoneNumber", "attempt", "walletAddress");

CREATE TABLE "RefundClaim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignAddress" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "amountWei" TEXT NOT NULL,
    "transactionHash" TEXT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    CONSTRAINT "RefundClaim_campaignAddress_fkey" FOREIGN KEY ("campaignAddress") REFERENCES "Campaign" ("address") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "RefundClaim_campaignAddress_transactionHash_logIndex_key"
ON "RefundClaim"("campaignAddress", "transactionHash", "logIndex");
CREATE INDEX "RefundClaim_walletAddress_blockNumber_idx"
ON "RefundClaim"("walletAddress", "blockNumber");
