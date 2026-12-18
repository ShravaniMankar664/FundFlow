import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { privateKeyToAccount } from "viem/accounts";

const account = privateKeyToAccount(`0x${"1".repeat(64)}`);
const app = createApp();
const origin = "http://localhost:5173";

async function begin() {
  const nonceResponse = await request(app).get(`/api/auth/nonce?address=${account.address}`);
  const nonce = nonceResponse.body.nonce as string;
  const message = `${new URL(origin).host} wants you to sign in with your Ethereum account:\n${account.address}\n\nSign in to FundFlow.\n\nURI: ${origin}\nVersion: 1\nChain ID: 31337\nNonce: ${nonce}\nIssued At: ${new Date(Date.now() - 1000).toISOString()}\nExpiration Time: ${new Date(Date.now() + 60_000).toISOString()}`;
  const signature = await account.signMessage({ message });
  return { address: account.address, message, signature, nonce };
}

describe("SIWE authentication", () => {
  it("accepts exact fields, starts a session, and consumes nonce once", async () => {
    const signed = await begin();
    const accepted = await request(app).post("/api/auth/verify").send(signed);
    expect(accepted.status).toBe(200);
    const replay = await request(app).post("/api/auth/verify").send(signed);
    expect(replay.status).toBe(401);
  });

  it.each([
    ["suffix domain", (m: string) => m.replace("localhost:5173 wants", "localhost:5173.attacker.test wants")],
    ["wrong URI", (m: string) => m.replace(`URI: ${origin}`, "URI: https://attacker.test")],
    ["wrong signed address", (m: string) => m.replace(account.address, `0x${"2".repeat(40)}`)],
    ["wrong chain", (m: string) => m.replace("Chain ID: 31337", "Chain ID: 1")],
    ["expired message", (m: string) => m.replace(/Expiration Time: .+/, `Expiration Time: ${new Date(Date.now() - 1000).toISOString()}`)],
    ["future issued at", (m: string) => m.replace(/Issued At: .+/, `Issued At: ${new Date(Date.now() + 60_000).toISOString()}`)],
  ])("rejects %s", async (_name, change) => {
    const signed = await begin();
    const message = change(signed.message);
    const signature = await account.signMessage({ message });
    expect((await request(app).post("/api/auth/verify").send({ ...signed, message, signature })).status).toBe(401);
  });

  it("requires the matching CSRF token and origin to log out", async () => {
    const signed = await begin();
    const login = await request(app).post("/api/auth/verify").send(signed);
    const cookie = login.headers["set-cookie"][0].split(";")[0];
    expect((await request(app).post("/api/auth/logout").set("Cookie", cookie).set("Origin", origin)).status).toBe(403);
    expect((await request(app).post("/api/auth/logout").set("Cookie", cookie).set("Origin", origin).set("x-csrf-token", login.body.csrfToken)).status).toBe(204);
  });
});
