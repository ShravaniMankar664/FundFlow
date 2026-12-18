CREATE TABLE "EvidenceFile" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "campaignAddress" TEXT NOT NULL,
  "milestoneNumber" INTEGER NOT NULL,
  "uploader" TEXT NOT NULL,
  "sha256" TEXT NOT NULL,
  "mediaType" TEXT NOT NULL,
  "byteSize" INTEGER NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "EvidenceFile_campaignAddress_milestoneNumber_createdAt_idx"
ON "EvidenceFile"("campaignAddress", "milestoneNumber", "createdAt");

CREATE INDEX "EvidenceFile_uploader_createdAt_idx"
ON "EvidenceFile"("uploader", "createdAt");
