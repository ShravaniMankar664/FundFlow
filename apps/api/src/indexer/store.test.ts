import { describe, expect, it } from "vitest";
import { createDatabase } from "../db.js";
import { rollbackAfterBlock, storeIndexedBlock, storeIndexedEvent } from "./store.js";

describe("idempotent event storage", () => {
  it("ignores duplicate logs and advances the cursor only after a complete block", async () => {
    const db = createDatabase(":memory:");
    await db.$executeRawUnsafe(`CREATE TABLE Deployment (id TEXT PRIMARY KEY, chainId TEXT NOT NULL, factoryAddress TEXT NOT NULL, genesisBlockHash TEXT NOT NULL, deploymentBlock BIGINT NOT NULL, runId TEXT NOT NULL, indexedThrough BIGINT NOT NULL DEFAULT 0, indexedBlockHash TEXT, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
    await db.$executeRawUnsafe(`CREATE TABLE Block (id TEXT PRIMARY KEY, deploymentId TEXT NOT NULL REFERENCES Deployment(id), number BIGINT NOT NULL, hash TEXT NOT NULL, parentHash TEXT NOT NULL, UNIQUE(deploymentId,number))`);
    await db.$executeRawUnsafe(`CREATE TABLE ChainEvent (id TEXT PRIMARY KEY, deploymentId TEXT NOT NULL REFERENCES Deployment(id), transactionHash TEXT NOT NULL, logIndex INTEGER NOT NULL, blockNumber BIGINT NOT NULL, blockHash TEXT NOT NULL, contractAddress TEXT NOT NULL, eventName TEXT NOT NULL, payloadJson TEXT NOT NULL, UNIQUE(deploymentId,transactionHash,logIndex))`);
    const event = { deploymentId:"local-31337-genesis-a", chainId:"31337", genesisBlockHash:"0xgenesis", factoryAddress:"0xfactory", deploymentBlock:1n, runId:"run-a", transactionHash:"0xabc", logIndex:0, blockNumber:12n, blockHash:"0xblock", parentHash:"0xparent", contractAddress:"0xfactory", eventName:"ContributionReceived", payload:{ amountWei:900719925474099312345n } };
    const first = await storeIndexedEvent(db, event);
    const duplicate = await storeIndexedEvent(db, event);
    expect(first.inserted).toBe(true);
    expect(duplicate.inserted).toBe(false);
    expect(await db.chainEvent.count()).toBe(1);
    let deployment = await db.deployment.findUniqueOrThrow({ where:{ id:event.deploymentId } });
    expect(deployment.indexedThrough).toBe(0n);
    await storeIndexedBlock(db, { deploymentId:event.deploymentId, chainId:event.chainId, genesisBlockHash:event.genesisBlockHash, factoryAddress:event.factoryAddress, deploymentBlock:event.deploymentBlock, runId:event.runId, number:event.blockNumber, hash:event.blockHash, parentHash:event.parentHash });
    deployment = await db.deployment.findUniqueOrThrow({ where:{ id:event.deploymentId } });
    expect(deployment.indexedThrough).toBe(12n);
    expect(deployment.indexedBlockHash).toBe(event.blockHash);
    expect(JSON.parse((await db.chainEvent.findFirstOrThrow()).payloadJson).amountWei).toBe("900719925474099312345");
    await expect(storeIndexedEvent(db, { ...event, blockNumber:13n, blockHash:"0xreorg" })).rejects.toThrow("Canonicality conflict");
    await expect(storeIndexedEvent(db, { ...event, runId:"run-b" })).rejects.toThrow("identity");
    await storeIndexedBlock(db, { deploymentId:event.deploymentId, chainId:event.chainId, genesisBlockHash:event.genesisBlockHash, factoryAddress:event.factoryAddress, deploymentBlock:event.deploymentBlock, runId:event.runId, number:13n, hash:"0xnext", parentHash:event.blockHash });
    const next = { ...event, transactionHash:"0xdef", logIndex:0, blockNumber:13n, blockHash:"0xnext", parentHash:event.blockHash };
    await storeIndexedEvent(db, next);
    await rollbackAfterBlock(db, event.deploymentId, event.blockNumber);
    expect(await db.chainEvent.count()).toBe(1);
    expect(await db.block.count()).toBe(1);
    deployment = await db.deployment.findUniqueOrThrow({ where:{ id:event.deploymentId } });
    expect(deployment.indexedThrough).toBe(event.blockNumber);
    await db.$disconnect();
  });
});
