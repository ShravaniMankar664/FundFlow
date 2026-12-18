import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { keccak256, toBytes } from "viem";
import { canonicalizeJson } from "@fundflow/shared";
import { database } from "../db.js";
import { requireCsrf, requireSession } from "../auth.js";

const schema = z.object({
  title: z.string().trim().min(5).max(100),
  description: z.string().trim().min(20).max(5000),
  category: z.string().trim().min(2).max(40),
  milestones: z.array(z.object({ title: z.string().trim().min(3).max(100), allocationBps: z.number().int().min(1).max(10_000) }).strict()).min(1).max(10),
}).strict().refine((draft) => draft.milestones.reduce((total, item) => total + item.allocationBps, 0) === 10_000, "Milestone allocations must total 10,000 basis points.");

export const draftRoutes = Router();
draftRoutes.post("/", requireSession, requireCsrf, async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid campaign metadata.", details: parsed.error.flatten() });
  const payloadJson = canonicalizeJson(parsed.data);
  const metadataHash = keccak256(toBytes(payloadJson));
  const expiresAt = new Date(Date.now() + 24 * 60 * 60_000);
  const draft = await database.campaignDraft.create({ data: { id: randomUUID(), creator: res.locals.walletAddress, payloadJson, metadataHash, expiresAt } });
  res.status(201).json({ id: draft.id, creator: draft.creator, metadataHash: draft.metadataHash, payload: JSON.parse(draft.payloadJson), expiresAt: draft.expiresAt });
});

draftRoutes.get("/", requireSession, async (_req, res) => {
  const drafts = await database.campaignDraft.findMany({ where: { creator: res.locals.walletAddress, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  res.json(drafts.map((draft) => ({ id: draft.id, metadataHash: draft.metadataHash, payload: JSON.parse(draft.payloadJson), expiresAt: draft.expiresAt })));
});
