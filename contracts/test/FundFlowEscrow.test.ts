import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { network } from "hardhat";

const DAY = 24 * 60 * 60;
const METADATA_HASH = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
async function setup() {
  const { viem, networkHelpers } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [creator, alice, bob] = await viem.getWalletClients();
  const escrow = await viem.deployContract("FundFlowEscrow", [creator.account.address, 100n, BigInt(Math.floor(Date.now()/1000)+1000), METADATA_HASH, ["Build", "Launch"], [5000, 5000]]);
  return { viem, networkHelpers, publicClient, creator, alice, bob, escrow };
}
async function timeAt(networkHelpers: any, timestamp: bigint) {
  await networkHelpers.time.increaseTo(timestamp);
}
async function send(publicClient: any, wallet: any, address: `0x${string}`, abi: any, functionName: string, args: any[] = [], value?: bigint) {
  const hash = await wallet.writeContract({ address, abi, functionName, args, ...(value === undefined ? {} : { value }) });
  await publicClient.waitForTransactionReceipt({ hash });
}

describe("FundFlowEscrow", () => {
  it("rejects malformed schedule and disallows creator contribution", async () => {
    const { viem, creator, escrow } = await setup();
    await assert.rejects(() => viem.deployContract("FundFlowEscrow", [creator.account.address, 1n, 9999999999n, METADATA_HASH, ["A"], [9000]]));
    await assert.rejects(() => escrow.write.contribute({ value: 1n }));
  });

  it("accepts contributions before, not at, the deadline; failed funding permits full refund", async () => {
    const { networkHelpers, publicClient, alice, escrow } = await setup();
    const deadline = await escrow.read.deadline();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 50n);
    await timeAt(networkHelpers, deadline);
    await assert.rejects(() => send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 1n));
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");
    assert.equal(await escrow.read.refundPool(), 50n);
    await send(publicClient, alice, escrow.address, escrow.abi, "claimRefund");
    assert.equal(await escrow.read.hasClaimedRefund([alice.account.address]), true);
  });

  it("finalizes funding, approves a milestone at exactly 50% quorum, and allows creator withdrawal", async () => {
    const { networkHelpers, publicClient, creator, alice, bob, escrow } = await setup();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 50n);
    await send(publicClient, bob, escrow.address, escrow.abi, "contribute", [], 50n);
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");
    await send(publicClient, creator, escrow.address, escrow.abi, "submitEvidence", ["0x1111111111111111111111111111111111111111111111111111111111111111", "evidence"]);
    await send(publicClient, alice, escrow.address, escrow.abi, "vote", [true]);
    await timeAt(networkHelpers, (await escrow.read.milestone([0n])).voteEndsAt);
    await send(publicClient, bob, escrow.address, escrow.abi, "finalizeVote");
    assert.equal(await escrow.read.creatorClaimable(), 50n);
    await send(publicClient, creator, escrow.address, escrow.abi, "withdrawCreatorFunds");
    assert.equal(await escrow.read.creatorClaimable(), 0n);
    assert.equal(await escrow.read.approvedAllocations(), 50n);
  });

  it("rejects duplicate votes and fails closed when participation misses quorum", async () => {
    const { viem, networkHelpers, publicClient, alice, bob, creator, escrow } = await setup();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 49n);
    await send(publicClient, bob, escrow.address, escrow.abi, "contribute", [], 51n);
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");
    await send(publicClient, creator, escrow.address, escrow.abi, "submitEvidence", ["0x1111111111111111111111111111111111111111111111111111111111111111", "evidence"]);
    await send(publicClient, alice, escrow.address, escrow.abi, "vote", [true]);
    await assert.rejects(() => alice.writeContract({ address: escrow.address, abi: escrow.abi, functionName: "vote", args: [false] }));
    await timeAt(networkHelpers, (await escrow.read.milestone([0n])).voteEndsAt);
    await send(publicClient, bob, escrow.address, escrow.abi, "finalizeVote");
    assert.equal((await escrow.read.milestone([0n])).status, 3);
    assert.equal(await escrow.read.state(), 1);
    assert.equal(await escrow.read.refundPool(), 0n);
  });

  it("blocks a refund callback from claiming a second time", async () => {
    const { viem, networkHelpers, publicClient, creator, escrow } = await setup();
    const attacker = await viem.deployContract("ReentrantRefundAttacker", [escrow.address]);
    const contributionHash = await attacker.write.contribute({ value: 50n });
    await publicClient.waitForTransactionReceipt({ hash: contributionHash });
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, creator, escrow.address, escrow.abi, "finalizeFunding");
    const claimHash = await attacker.write.claim();
    await publicClient.waitForTransactionReceipt({ hash: claimHash });
    assert.equal(await attacker.read.nestedClaimSucceeded(), false);
    assert.equal(await escrow.read.hasClaimedRefund([attacker.address]), true);
    assert.equal(await publicClient.getBalance({ address: escrow.address }), 0n);
    assert.equal(await publicClient.getBalance({ address: attacker.address }), 50n);
  });

  it("supports one retry, resets vote weight, then halts after the second failed attempt", async () => {
    const { networkHelpers, publicClient, creator, alice, bob, escrow } = await setup();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 50n);
    await send(publicClient, bob, escrow.address, escrow.abi, "contribute", [], 50n);
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");
    for (let attempt=0; attempt<2; attempt++) {
      await send(publicClient, creator, escrow.address, escrow.abi, "submitEvidence", [`0x${String(attempt+1).padStart(64,"0")}`, "evidence"]);
      // Alice's 50% no vote is enough to make approval mathematically impossible.
      await send(publicClient, alice, escrow.address, escrow.abi, "vote", [false]);
      if (attempt === 0) {
        assert.equal((await escrow.read.milestone([0n])).attempts, 1);
      }
    }
    assert.equal(await escrow.read.state(), 2);
    assert.equal(await escrow.read.refundPool(), 100n);
  });

  it("halts after retry submission deadline expires", async () => {
    const { networkHelpers, publicClient, creator, alice, bob, escrow } = await setup();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 50n);
    await send(publicClient, bob, escrow.address, escrow.abi, "contribute", [], 50n);
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");
    await send(publicClient, creator, escrow.address, escrow.abi, "submitEvidence", ["0x1111111111111111111111111111111111111111111111111111111111111111", "evidence"]);
    await send(publicClient, alice, escrow.address, escrow.abi, "vote", [false]);
    // A 50% no vote is already decisive because yes must be strictly greater.
    assert.equal((await escrow.read.milestone([0n])).status, 3);
    await timeAt(networkHelpers, await escrow.read.nextSubmitBy());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeOverdueSubmission");
    assert.equal(await escrow.read.state(), 2);
  });

  it("allows sequential milestone releases and completes only after the final milestone", async () => {
    const { networkHelpers, publicClient, creator, alice, bob, escrow } = await setup();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 60n);
    await send(publicClient, bob, escrow.address, escrow.abi, "contribute", [], 40n);
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");

    for (let index = 0; index < 2; index++) {
      await send(publicClient, creator, escrow.address, escrow.abi, "submitEvidence", [`0x${String(index+11).padStart(64,"0")}`, "evidence"]);
      // Alice has 60% weight, enough to meet quorum and make approval decisive.
      await send(publicClient, alice, escrow.address, escrow.abi, "vote", [true]);
      if (index === 0) {
        assert.equal(await escrow.read.currentMilestone(), 1n);
        assert.equal(await escrow.read.approvedAllocations(), 50n);
      }
    }
    assert.equal(await escrow.read.state(), 3);
    assert.equal(await escrow.read.approvedAllocations(), 100n);
    await send(publicClient, creator, escrow.address, escrow.abi, "withdrawCreatorFunds");
    assert.equal(await escrow.read.creatorClaimable(), 0n);
  });

  it("uses the fixed post-release refund pool and leaves rounding dust unclaimed", async () => {
    const { networkHelpers, publicClient, creator, alice, bob, escrow } = await setup();
    await send(publicClient, alice, escrow.address, escrow.abi, "contribute", [], 1n);
    await send(publicClient, bob, escrow.address, escrow.abi, "contribute", [], 100n);
    await timeAt(networkHelpers, await escrow.read.deadline());
    await send(publicClient, alice, escrow.address, escrow.abi, "finalizeFunding");
    await send(publicClient, creator, escrow.address, escrow.abi, "submitEvidence", ["0x1111111111111111111111111111111111111111111111111111111111111111", "evidence"]);
    await send(publicClient, bob, escrow.address, escrow.abi, "vote", [true]);
    assert.equal(await escrow.read.approvedAllocations(), 50n);
    await timeAt(networkHelpers, await escrow.read.nextSubmitBy());
    await send(publicClient, bob, escrow.address, escrow.abi, "finalizeOverdueSubmission");
    assert.equal(await escrow.read.refundPool(), 51n);
    assert.equal(await escrow.read.refundDenominator(), 101n);
    await send(publicClient, alice, escrow.address, escrow.abi, "claimRefund");
    await send(publicClient, bob, escrow.address, escrow.abi, "claimRefund");
    // floor(51*1/101)=0 and floor(51*100/101)=50; the final wei remains dust.
    assert.equal(await publicClient.getBalance({ address: escrow.address }), 51n);
  });
});
