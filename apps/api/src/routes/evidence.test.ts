import { describe, expect, it } from "vitest";
import { createEvidenceHash, detectMediaType } from "./evidence.js";
import request from "supertest";
import { createApp } from "../app.js";
import { privateKeyToAccount } from "viem/accounts";

const app = createApp();
const owner = privateKeyToAccount(`0x${"5".repeat(64)}`);

describe("local evidence integrity helpers", () => {
  it("calculates the standard SHA-256 digest for exact file bytes", () => {
    expect(createEvidenceHash(Buffer.from("abc"))).toBe("0xba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("detects allowed file content from bytes instead of trusting its name", () => {
    expect(detectMediaType(Buffer.from("%PDF-1.7 sample"))).toBe("application/pdf");
    expect(detectMediaType(Buffer.from("plain text evidence"))).toBe("text/plain");
    expect(detectMediaType(Buffer.from("\u0000not text"))).toBeUndefined();
  });

  it("requires an authenticated session and CSRF proof before upload handling", async () => {
    const unauthenticated = await request(app).post("/api/evidence/0x0000000000000000000000000000000000000001/0").type("text/plain").send("evidence");
    expect(unauthenticated.status).toBe(401);

    const origin = "http://localhost:5173";
    const nonceResponse = await request(app).get(`/api/auth/nonce?address=${owner.address}`);
    const nonce = nonceResponse.body.nonce as string;
    const message = `localhost:5173 wants you to sign in with your Ethereum account:\n${owner.address}\n\nSign in to FundFlow.\n\nURI: ${origin}\nVersion: 1\nChain ID: 31337\nNonce: ${nonce}\nIssued At: ${new Date(Date.now() - 1000).toISOString()}\nExpiration Time: ${new Date(Date.now() + 60000).toISOString()}`;
    const signature = await owner.signMessage({ message });
    const login = await request(app).post("/api/auth/verify").send({ address: owner.address, message, signature });
    const cookie = login.headers["set-cookie"][0].split(";")[0];
    const missingCsrf = await request(app).post("/api/evidence/0x0000000000000000000000000000000000000001/0").set("Cookie", cookie).set("Origin", origin).type("text/plain").send("evidence");
    expect(missingCsrf.status).toBe(403);
  });
});
