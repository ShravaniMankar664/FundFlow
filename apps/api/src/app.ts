import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { authRoutes } from "./auth.js";
import { draftRoutes } from "./routes/drafts.js";
import { evidenceRoutes } from "./routes/evidence.js";
import { campaignMetadataRoutes } from "./routes/campaign-metadata.js";
import { indexedCampaignRoutes } from "./routes/indexed-campaigns.js";
import { allowedWebOrigins } from "./origins.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: allowedWebOrigins, credentials: true }));
  app.use(express.json({ limit: "64kb" }));
  app.use((req, _res, next) => {
    const cookies: Record<string, string> = {};
    for (const part of (req.headers.cookie ?? "").split(";")) {
      const [key, ...value] = part.trim().split("=");
      if (key) cookies[key] = decodeURIComponent(value.join("="));
    }
    (req as typeof req & { cookies: Record<string, string> }).cookies = cookies;
    next();
  });
  app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok", authority: "blockchain", projection: "sqlite-rebuildable" }));
  authRoutes(app);
  app.use("/api/drafts", draftRoutes);
  app.use("/api", campaignMetadataRoutes);
  app.use("/api", indexedCampaignRoutes);
  app.use("/api/evidence", evidenceRoutes);
  return app;
}
