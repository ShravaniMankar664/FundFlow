import type { PrismaClient } from "../generated/prisma/client.js";

export type IndexedEvent = {
  deploymentId: string;
  chainId: string;
  genesisBlockHash: string;
  factoryAddress: string;
  deploymentBlock: bigint;
  runId: string;
  transactionHash: string;
  logIndex: number;
  blockNumber: bigint;
  blockHash: string;
  parentHash: string;
  contractAddress: string;
  eventName: string;
  payload: Record<string, unknown>;
};

function stringifyBigInts(value: unknown): string {
  return JSON.stringify(value, (_key, item) => typeof item === "bigint" ? item.toString(10) : item);
}

/** Stores a decoded log and advances its deployment cursor as one DB transaction.
 * The event's stable chain identity makes retries safe after a process restart.
 */
export async function storeIndexedEvent(db: PrismaClient, event: IndexedEvent) {
  return db.$transaction(async (tx) => {
    const existingDeployment = await tx.deployment.findUnique({ where: { id: event.deploymentId } });
    if (existingDeployment && (existingDeployment.chainId !== event.chainId || existingDeployment.genesisBlockHash !== event.genesisBlockHash || existingDeployment.factoryAddress.toLowerCase() !== event.factoryAddress.toLowerCase() || existingDeployment.deploymentBlock !== event.deploymentBlock || existingDeployment.runId !== event.runId)) {
      throw new Error("Deployment identity cannot be reused for another chain.");
    }
    if (!existingDeployment) {
      await tx.deployment.create({ data: {
        id: event.deploymentId,
        chainId: event.chainId,
        factoryAddress: event.factoryAddress,
        genesisBlockHash: event.genesisBlockHash,
        deploymentBlock: event.deploymentBlock,
        runId: event.runId,
        indexedThrough: 0n,
      } });
    }
    const duplicate = await tx.chainEvent.findUnique({
      where: { deploymentId_transactionHash_logIndex: {
        deploymentId: event.deploymentId,
        transactionHash: event.transactionHash,
        logIndex: event.logIndex,
      } },
    });
    if (duplicate) {
      if (duplicate.blockHash !== event.blockHash || duplicate.blockNumber !== event.blockNumber) {
        throw new Error("Canonicality conflict: event is recorded at a different block; rollback and replay required.");
      }
      return { inserted: false, eventId: duplicate.id };
    }

    const id = `${event.deploymentId}:${event.transactionHash.toLowerCase()}:${event.logIndex}`;
    await tx.chainEvent.create({ data: {
      id, deploymentId: event.deploymentId, transactionHash: event.transactionHash,
      logIndex: event.logIndex, blockNumber: event.blockNumber, blockHash: event.blockHash,
      contractAddress: event.contractAddress, eventName: event.eventName,
      payloadJson: stringifyBigInts(event.payload),
    } });
    return { inserted: true, eventId: id };
  });
}

/** Record every canonical block, including empty blocks, so the cursor is meaningful. */
export async function storeIndexedBlock(db: PrismaClient, input: {
  deploymentId: string; chainId: string; genesisBlockHash: string; factoryAddress: string;
  deploymentBlock: bigint; runId: string; number: bigint; hash: string; parentHash: string;
}) {
  return db.$transaction(async (tx) => {
    const deployment = await tx.deployment.findUnique({ where: { id: input.deploymentId } });
    if (!deployment) throw new Error("Deployment must be registered before indexing blocks.");
    if (deployment.chainId !== input.chainId || deployment.genesisBlockHash !== input.genesisBlockHash ||
        deployment.factoryAddress.toLowerCase() !== input.factoryAddress.toLowerCase() ||
        deployment.deploymentBlock !== input.deploymentBlock || deployment.runId !== input.runId) {
      throw new Error("Deployment identity cannot be reused for another chain.");
    }
    const prior = await tx.block.findUnique({ where: { deploymentId_number: { deploymentId: input.deploymentId, number: input.number } } });
    if (prior && (prior.hash !== input.hash || prior.parentHash !== input.parentHash)) {
      throw new Error("Canonicality conflict: rollback to a common ancestor before storing this block.");
    }
    await tx.block.upsert({
      where: { deploymentId_number: { deploymentId: input.deploymentId, number: input.number } },
      create: { id: `${input.deploymentId}:${input.number}`, deploymentId: input.deploymentId, number: input.number, hash: input.hash, parentHash: input.parentHash },
      update: {},
    });
    if (input.number >= deployment.indexedThrough) {
      await tx.deployment.update({ where: { id: input.deploymentId }, data: { indexedThrough: input.number, indexedBlockHash: input.hash } });
    }
  });
}

/** Drop orphaned raw logs and block checkpoints after the last known common ancestor. */
export async function rollbackAfterBlock(db: PrismaClient, deploymentId: string, ancestor: bigint) {
  return db.$transaction(async (tx) => {
    await tx.chainEvent.deleteMany({ where: { deploymentId, blockNumber: { gt: ancestor } } });
    await tx.block.deleteMany({ where: { deploymentId, number: { gt: ancestor } } });
    const block = await tx.block.findUnique({ where: { deploymentId_number: { deploymentId, number: ancestor } } });
    await tx.deployment.update({ where: { id: deploymentId }, data: { indexedThrough: ancestor, indexedBlockHash: block?.hash ?? null } });
  });
}

/** Clear a deployment's raw history and projections while retaining its identity and metadata drafts. */
export async function resetIndexedDeployment(db: PrismaClient, deploymentId: string) {
  return db.$transaction(async (tx) => {
    const deployment = await tx.deployment.findUniqueOrThrow({ where: { id: deploymentId } });
    await tx.vote.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.contribution.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.refundClaim.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.milestone.deleteMany({ where: { campaign: { deploymentId } } });
    await tx.campaign.deleteMany({ where: { deploymentId } });
    await tx.chainEvent.deleteMany({ where: { deploymentId } });
    await tx.block.deleteMany({ where: { deploymentId } });
    const indexedThrough = deployment.deploymentBlock - 1n;
    await tx.deployment.update({ where: { id: deploymentId }, data: { indexedThrough, indexedBlockHash: null } });
    return { indexedThrough };
  });
}
