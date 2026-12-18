import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { privateKeyToAccount } from "viem/accounts";
import { keccak256, toBytes } from "viem";
import { canonicalizeJson } from "@fundflow/shared";

const app = createApp();
const origin = "http://localhost:5173";
const account = privateKeyToAccount(`0x${"3".repeat(64)}`);
const other = privateKeyToAccount(`0x${"4".repeat(64)}`);
async function login(wallet = account) {
  const { body: { nonce } } = await request(app).get(`/api/auth/nonce?address=${wallet.address}`);
  const message = `localhost:5173 wants you to sign in with your Ethereum account:\n${wallet.address}\n\nSign in to FundFlow.\n\nURI: ${origin}\nVersion: 1\nChain ID: 31337\nNonce: ${nonce}\nIssued At: ${new Date(Date.now()-1000).toISOString()}\nExpiration Time: ${new Date(Date.now()+60000).toISOString()}`;
  const signature = await wallet.signMessage({ message });
  return request(app).post("/api/auth/verify").send({ address: wallet.address, message, signature });
}
const valid = { title:"River cleanup", description:"A community river cleanup project description.", category:"Environment", milestones:[{title:"Survey",allocationBps:2500},{title:"Cleanup",allocationBps:7500}] };

describe("campaign draft routes", () => {
  it("denies unauthenticated writes and enforces CSRF", async () => {
    expect((await request(app).post("/api/drafts").send(valid)).status).toBe(401);
    const auth=await login(); const cookie=auth.headers["set-cookie"][0].split(";")[0];
    expect((await request(app).post("/api/drafts").set("Cookie",cookie).set("Origin",origin).send(valid)).status).toBe(403);
  });
  it("validates allocations and persists canonical metadata hash", async () => {
    const auth=await login(); const cookie=auth.headers["set-cookie"][0].split(";")[0]; const csrf=auth.body.csrfToken;
    const bad=await request(app).post("/api/drafts").set("Cookie",cookie).set("Origin",origin).set("x-csrf-token",csrf).send({...valid,milestones:[{title:"Only",allocationBps:9999}]});
    expect(bad.status).toBe(400);
    const saved=await request(app).post("/api/drafts").set("Cookie",cookie).set("Origin",origin).set("x-csrf-token",csrf).send(valid);
    expect(saved.status).toBe(201);
    expect(saved.body.metadataHash).toBe(keccak256(toBytes(canonicalizeJson(valid))));
    const mine=await request(app).get("/api/drafts").set("Cookie",cookie);
    expect(mine.status).toBe(200); expect(mine.body.some((d:any)=>d.id===saved.body.id)).toBe(true);
    const authOther=await login(other); const cookieOther=authOther.headers["set-cookie"][0].split(";")[0];
    const theirs=await request(app).get("/api/drafts").set("Cookie",cookieOther);
    expect(theirs.body.some((d:any)=>d.id===saved.body.id)).toBe(false);
  });
});
