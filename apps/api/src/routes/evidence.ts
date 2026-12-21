import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Router, raw } from "express";
import { createPublicClient, defineChain, getAddress, http } from "viem";
import { fundFlowEscrowAbi } from "@fundflow/contract-interface";
import { database } from "../db.js";
import { requireCsrf, requireSession } from "../auth.js";

const MAX_BYTES = 5 * 1024 * 1024;
const accepted = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf", "text/plain"]);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../");
const storageDirectory = resolve(root, process.env.EVIDENCE_STORAGE_DIR ?? "var/evidence");

export function detectMediaType(bytes: Buffer): string | undefined {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (bytes.length >= 5 && bytes.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!text.includes("\0")) return "text/plain";
  } catch { /* Not valid UTF-8 text. */ }
  return undefined;
}

export function createEvidenceHash(bytes: Uint8Array) {
  return `0x${createHash("sha256").update(bytes).digest("hex")}`;
}

const localChain = defineChain({
  id: Number(process.env.CHAIN_ID ?? 31337),
  name: "FundFlow Local",
  nativeCurrency: { name: "Test Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [process.env.LOCAL_CHAIN_RPC_URL ?? "http://127.0.0.1:8545"] } },
});
const chainClient = createPublicClient({ chain: localChain, transport: http() });

export const evidenceRoutes = Router();

// Binary upload uses raw bytes; filenames from browsers are never used on disk.
evidenceRoutes.post(
  "/:campaignAddress/:milestoneNumber",
  requireSession,
  requireCsrf,
  raw({ type: [...accepted], limit: MAX_BYTES }),
  async (req, res) => {
    const campaignAddress = String(req.params.campaignAddress);
    const milestoneNumber = Number(req.params.milestoneNumber);
    if (!/^0x[a-fA-F0-9]{40}$/.test(campaignAddress) || !Number.isInteger(milestoneNumber) || milestoneNumber < 0 || milestoneNumber > 9) {
      return res.status(400).json({ error: "Campaign address or milestone number is invalid." });
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0 || req.body.length > MAX_BYTES) {
      return res.status(400).json({ error: "Choose a non-empty evidence file smaller than 5 MiB." });
    }
    const claimedType = req.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    const detectedType = detectMediaType(req.body);
    if (!claimedType || !accepted.has(claimedType) || claimedType !== detectedType) {
      return res.status(415).json({ error: "File content must match PNG, JPEG, WebP, PDF, or UTF-8 plain text." });
    }

    let creator: string;
    try {
      creator = await chainClient.readContract({ address: getAddress(campaignAddress), abi: fundFlowEscrowAbi, functionName: "creator" });
    } catch {
      return res.status(404).json({ error: "Campaign is not available on the configured local chain." });
    }
    const uploader = String(res.locals.walletAddress);
    if (creator.toLowerCase() !== uploader.toLowerCase()) return res.status(403).json({ error: "Only the on-chain campaign creator may upload milestone evidence." });

    const id = randomUUID();
    const extension = ({ "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "application/pdf": ".pdf", "text/plain": ".txt" } as const)[detectedType as "image/png"];
    const filePath = resolve(storageDirectory, `${id}${extension}`);
    await mkdir(storageDirectory, { recursive: true });
    await writeFile(filePath, req.body, { flag: "wx", mode: 0o600 });
    const sha256 = createEvidenceHash(req.body);
    try {
      const evidence = await database.evidenceFile.create({ data: {
        id,
        campaignAddress: getAddress(campaignAddress).toLowerCase(),
        milestoneNumber,
        uploader,
        sha256,
        mediaType: detectedType,
        byteSize: req.body.length,
      } });
      return res.status(201).json({ id: evidence.id, sha256: evidence.sha256, mediaType: evidence.mediaType, byteSize: evidence.byteSize, reference: `/api/evidence/file/${evidence.id}` });
    } catch (error) {
      await unlink(filePath).catch(() => undefined);
      throw error;
    }
  },
);

evidenceRoutes.get("/file/:id", async (req, res) => {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(404).json({ error: "Evidence file not found." });
  const evidence = await database.evidenceFile.findUnique({ where: { id: req.params.id } });
  if (!evidence) return res.status(404).json({ error: "Evidence file not found." });
  try {
    const milestone = await chainClient.readContract({ address: getAddress(evidence.campaignAddress), abi: fundFlowEscrowAbi, functionName: "milestone", args: [BigInt(evidence.milestoneNumber)] });
    if (milestone.evidenceHash.toLowerCase() !== evidence.sha256.toLowerCase() || milestone.evidenceReference !== `/api/evidence/file/${evidence.id}`) {
      return res.status(404).json({ error: "Evidence is not the file currently committed by this campaign milestone." });
    }
  } catch {
    return res.status(404).json({ error: "Evidence commitment is unavailable on the configured chain." });
  }
  const extension = extname(evidence.id) || ({ "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "application/pdf": ".pdf", "text/plain": ".txt" } as Record<string, string>)[evidence.mediaType];
  const path = resolve(storageDirectory, `${evidence.id}${extension}`);
  if (!path.startsWith(`${storageDirectory}/`)) return res.status(404).json({ error: "Evidence file not found." });
  try {
    const bytes = await readFile(path);
    if (createEvidenceHash(bytes) !== evidence.sha256) return res.status(409).json({ error: "Stored file integrity check failed." });
    res.setHeader("Content-Type", evidence.mediaType);
    res.setHeader("Content-Length", String(evidence.byteSize));
    res.setHeader("Content-Disposition", `attachment; filename="fundflow-evidence${extension}"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    return res.send(bytes);
  } catch {
    return res.status(404).json({ error: "Evidence file is unavailable." });
  }
});

/** Return local evidence records only when their digest and reference match the live escrow commitment. */
evidenceRoutes.get("/:campaignAddress/:milestoneNumber", async (req, res) => {
  const candidate = String(req.params.campaignAddress);
  const milestoneNumber = Number(req.params.milestoneNumber);
  if (!/^0x[a-fA-F0-9]{40}$/.test(candidate) || !Number.isInteger(milestoneNumber) || milestoneNumber < 0 || milestoneNumber > 9) {
    return res.status(400).json({ error: "Campaign address or milestone number is invalid." });
  }
  try {
    const escrow = getAddress(candidate);
    const milestone = await chainClient.readContract({ address: escrow, abi: fundFlowEscrowAbi, functionName: "milestone", args: [BigInt(milestoneNumber)] });
    const commitment = milestone.evidenceHash.toLowerCase();
    const files = await database.evidenceFile.findMany({
      where: { campaignAddress: escrow.toLowerCase(), milestoneNumber },
      orderBy: { createdAt: "desc" },
      select: { id: true, sha256: true, mediaType: true, byteSize: true, createdAt: true },
    });
    return res.json({
      campaignAddress: escrow.toLowerCase(), milestoneNumber, attempt: milestone.attempts,
      committedHash: commitment === `0x${"0".repeat(64)}` ? null : commitment,
      evidenceReference: milestone.evidenceReference,
      files: files.map((file) => ({ ...file, reference: `/api/evidence/file/${file.id}`, matchesCommitment: file.sha256.toLowerCase() === commitment && milestone.evidenceReference === `/api/evidence/file/${file.id}` })),
      integrityMeaning: "A matching digest confirms file bytes only; it does not prove that the evidence is truthful or that real-world work is complete.",
    });
  } catch {
    return res.status(404).json({ error: "Campaign or milestone is unavailable on the configured chain." });
  }
});
