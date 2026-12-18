-- CreateTable
CREATE TABLE "Deployment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "chainId" TEXT NOT NULL,
    "factoryAddress" TEXT NOT NULL,
    "genesisBlockHash" TEXT NOT NULL,
    "deploymentBlock" BIGINT NOT NULL,
    "runId" TEXT NOT NULL,
    "indexedThrough" BIGINT NOT NULL DEFAULT 0,
    "indexedBlockHash" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Block" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deploymentId" TEXT NOT NULL,
    "number" BIGINT NOT NULL,
    "hash" TEXT NOT NULL,
    "parentHash" TEXT NOT NULL,
    CONSTRAINT "Block_deploymentId_fkey" FOREIGN KEY ("deploymentId") REFERENCES "Deployment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ChainEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "deploymentId" TEXT NOT NULL,
    "transactionHash" TEXT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    "blockHash" TEXT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    CONSTRAINT "ChainEvent_deploymentId_fkey" FOREIGN KEY ("deploymentId") REFERENCES "Deployment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Campaign" (
    "address" TEXT NOT NULL PRIMARY KEY,
    "deploymentId" TEXT NOT NULL,
    "creator" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "metadataHash" TEXT NOT NULL,
    "goalWei" TEXT NOT NULL,
    "totalRaisedWei" TEXT NOT NULL DEFAULT '0',
    "releasedWei" TEXT NOT NULL DEFAULT '0',
    "refundableWei" TEXT NOT NULL DEFAULT '0',
    "deadline" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "currentMilestone" INTEGER NOT NULL DEFAULT 0,
    "createdBlock" BIGINT NOT NULL,
    "updatedBlock" BIGINT NOT NULL,
    CONSTRAINT "Campaign_deploymentId_fkey" FOREIGN KEY ("deploymentId") REFERENCES "Deployment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Milestone" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignAddress" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "allocationBps" INTEGER NOT NULL,
    "allocationWei" TEXT NOT NULL DEFAULT '0',
    "state" TEXT NOT NULL,
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "nextSubmitBy" BIGINT,
    "evidenceHash" TEXT,
    "evidenceRef" TEXT,
    "yesWeightWei" TEXT NOT NULL DEFAULT '0',
    "noWeightWei" TEXT NOT NULL DEFAULT '0',
    "participationWei" TEXT NOT NULL DEFAULT '0',
    CONSTRAINT "Milestone_campaignAddress_fkey" FOREIGN KEY ("campaignAddress") REFERENCES "Campaign" ("address") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Contribution" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignAddress" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "amountWei" TEXT NOT NULL,
    "transactionHash" TEXT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    CONSTRAINT "Contribution_campaignAddress_fkey" FOREIGN KEY ("campaignAddress") REFERENCES "Campaign" ("address") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "campaignAddress" TEXT NOT NULL,
    "walletAddress" TEXT NOT NULL,
    "milestoneNumber" INTEGER NOT NULL,
    "support" BOOLEAN NOT NULL,
    "weightWei" TEXT NOT NULL,
    "transactionHash" TEXT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    CONSTRAINT "Vote_campaignAddress_fkey" FOREIGN KEY ("campaignAddress") REFERENCES "Campaign" ("address") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CampaignDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "creator" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "metadataHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "publishedAddress" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "Deployment_chainId_genesisBlockHash_factoryAddress_key" ON "Deployment"("chainId", "genesisBlockHash", "factoryAddress");

-- CreateIndex
CREATE INDEX "Block_deploymentId_hash_idx" ON "Block"("deploymentId", "hash");

-- CreateIndex
CREATE UNIQUE INDEX "Block_deploymentId_number_key" ON "Block"("deploymentId", "number");

-- CreateIndex
CREATE INDEX "ChainEvent_deploymentId_blockNumber_logIndex_idx" ON "ChainEvent"("deploymentId", "blockNumber", "logIndex");

-- CreateIndex
CREATE INDEX "ChainEvent_contractAddress_eventName_idx" ON "ChainEvent"("contractAddress", "eventName");

-- CreateIndex
CREATE UNIQUE INDEX "ChainEvent_deploymentId_transactionHash_logIndex_key" ON "ChainEvent"("deploymentId", "transactionHash", "logIndex");

-- CreateIndex
CREATE INDEX "Campaign_deploymentId_status_createdBlock_idx" ON "Campaign"("deploymentId", "status", "createdBlock");

-- CreateIndex
CREATE INDEX "Campaign_creator_createdBlock_idx" ON "Campaign"("creator", "createdBlock");

-- CreateIndex
CREATE INDEX "Campaign_category_status_idx" ON "Campaign"("category", "status");

-- CreateIndex
CREATE INDEX "Milestone_campaignAddress_state_idx" ON "Milestone"("campaignAddress", "state");

-- CreateIndex
CREATE UNIQUE INDEX "Milestone_campaignAddress_number_key" ON "Milestone"("campaignAddress", "number");

-- CreateIndex
CREATE INDEX "Contribution_walletAddress_blockNumber_idx" ON "Contribution"("walletAddress", "blockNumber");

-- CreateIndex
CREATE INDEX "Contribution_campaignAddress_walletAddress_idx" ON "Contribution"("campaignAddress", "walletAddress");

-- CreateIndex
CREATE UNIQUE INDEX "Contribution_campaignAddress_transactionHash_logIndex_key" ON "Contribution"("campaignAddress", "transactionHash", "logIndex");

-- CreateIndex
CREATE INDEX "Vote_walletAddress_blockNumber_idx" ON "Vote"("walletAddress", "blockNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_campaignAddress_milestoneNumber_walletAddress_key" ON "Vote"("campaignAddress", "milestoneNumber", "walletAddress");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_campaignAddress_transactionHash_logIndex_key" ON "Vote"("campaignAddress", "transactionHash", "logIndex");

-- CreateIndex
CREATE INDEX "CampaignDraft_creator_expiresAt_idx" ON "CampaignDraft"("creator", "expiresAt");
