import { randomBytes, createHash } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { verifyMessage, getAddress } from "viem";
import { allowedWebOrigins, isAllowedWebOrigin } from "./origins.js";

type Nonce = { value: string; expires: number };
type Session = { address: `0x${string}`; expires: number; csrf: string };
const nonces = new Map<string, Nonce>();
const sessions = new Map<string, Session>();
const COOKIE = "fundflow_session";
const ttl = 30 * 60_000;
const random = (n = 32) => randomBytes(n).toString("hex");

function parseSiwe(message: string) {
  const lines = message.split(/\r?\n/);
  const match = /^([^ ]+) wants you to sign in with your Ethereum account:$/.exec(lines[0] ?? "");
  if (!match) return undefined;
  const fields = new Map<string, string>();
  for (const line of lines.slice(1)) {
    const i = line.indexOf(": ");
    if (i > 0) fields.set(line.slice(0, i), line.slice(i + 2));
  }
  return { domain: match[1], address: lines[1], uri: fields.get("URI"), version: fields.get("Version"), chainId: fields.get("Chain ID"), nonce: fields.get("Nonce"), issuedAt: fields.get("Issued At"), expirationTime: fields.get("Expiration Time") };
}

function cookieOptions() {
  return { httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: ttl };
}

export function authRoutes(app: import("express").Express) {
  app.get("/api/auth/nonce", (req, res) => {
    const address = String(req.query.address ?? "");
    if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return res.status(400).json({ error: "A valid wallet address is required." });
    const nonce = random(24);
    nonces.set(address.toLowerCase(), { value: nonce, expires: Date.now() + 5 * 60_000 });
    res.json({ nonce });
  });

  app.post("/api/auth/verify", async (req, res) => {
    const { address, message, signature } = req.body ?? {};
    if (typeof address !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(address) || typeof message !== "string" || typeof signature !== "string") return res.status(400).json({ error: "Invalid sign-in request." });
    const pending = nonces.get(address.toLowerCase());
    // Consume first so even malformed or failed attempts cannot replay a nonce.
    nonces.delete(address.toLowerCase());
    if (!pending || pending.expires < Date.now()) return res.status(401).json({ error: "Nonce is missing or expired." });
    const siwe = parseSiwe(message);
    const messageOrigin = allowedWebOrigins.find((candidate) => {
      const origin = new URL(candidate);
      return origin.host === siwe?.domain && origin.origin === siwe?.uri;
    });
    const expires = siwe?.expirationTime ? Date.parse(siwe.expirationTime) : NaN;
    const issuedAt = siwe?.issuedAt ? Date.parse(siwe.issuedAt) : NaN;
    if (!siwe || !messageOrigin || siwe.address?.toLowerCase() !== address.toLowerCase() || siwe.version !== "1" || siwe.chainId !== (process.env.CHAIN_ID ?? "31337") || siwe.nonce !== pending.value || !Number.isFinite(issuedAt) || issuedAt > Date.now() || !Number.isFinite(expires) || expires <= Date.now()) return res.status(401).json({ error: "SIWE fields do not match this session, domain, chain, or expiry." });
    try {
      const valid = await verifyMessage({ address: getAddress(address), message, signature: signature as `0x${string}` });
      if (!valid) return res.status(401).json({ error: "Wallet signature is invalid." });
    } catch { return res.status(401).json({ error: "Wallet signature is invalid." }); }
    const sid = random();
    const csrf = random();
    sessions.set(createHash("sha256").update(sid).digest("hex"), { address: getAddress(address), expires: Date.now() + ttl, csrf });
    res.cookie(COOKIE, sid, cookieOptions());
    res.json({ address: getAddress(address), csrfToken: csrf, expiresIn: ttl });
  });

  app.get("/api/auth/me", (req, res) => {
    const session = sessionFrom(req);
    if (!session) return res.status(401).json({ error: "Not signed in." });
    res.json({ address: session.address, csrfToken: session.csrf });
  });
  app.post("/api/auth/logout", requireSession, requireCsrf, (req, res) => {
    const sid = req.cookies?.[COOKIE];
    if (sid) sessions.delete(createHash("sha256").update(sid).digest("hex"));
    res.clearCookie(COOKIE, { ...cookieOptions(), maxAge: undefined });
    res.status(204).end();
  });
}

function sessionFrom(req: Request) {
  const sid = req.cookies?.[COOKIE];
  if (!sid) return undefined;
  const key = createHash("sha256").update(sid).digest("hex");
  const session = sessions.get(key);
  if (!session || session.expires <= Date.now()) { sessions.delete(key); return undefined; }
  return session;
}
export function requireSession(req: Request, res: Response, next: NextFunction) {
  const session = sessionFrom(req);
  if (!session) return res.status(401).json({ error: "Sign-in required." });
  res.locals.walletAddress = session.address;
  next();
}
export function requireCsrf(req: Request, res: Response, next: NextFunction) {
  const session = sessionFrom(req);
  const origin = req.get("origin") ?? "";
  if (!session || !isAllowedWebOrigin(origin) || req.get("x-csrf-token") !== session.csrf) return res.status(403).json({ error: "CSRF validation failed." });
  next();
}
