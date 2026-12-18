# FundFlow Implementation Plan

**Approved implementation plan.** Core contracts, API foundations, local wallet flows, raw event scanner, React Three Fiber landing scene, and academic artifacts now exist. Follow `PROJECT_STATUS.md` for actual tested versus incomplete work. Development remains local only; no public-chain deployment or real funds are in scope.

## Approved product and contract rules

These rules are settled and must not be changed silently during implementation:

1. Funding accepts ETH only while `block.timestamp < deadline`. Anyone may finalize funding at or after the deadline. The goal is a minimum; funding succeeds when total contributions are at least the goal. Contributions remain open until the deadline, even after reaching the goal.
2. At creation, the creator supplies an ordered milestone schedule of at most 10 items. Shares are basis points and must total 10,000. The schedule is immutable after the first contribution. The final milestone receives the arithmetic remainder so the planned allocations sum exactly to total raised.
3. The creator cannot contribute to their own campaign. After successful funding finalization, each contributor's contribution amount is fixed as their voting weight and the denominator is fixed.
4. For each milestone the creator may submit immutable evidence reference and `bytes32` content digest for each of at most two attempts, only for the current milestone. Evidence is an off-chain claim; the contract does not verify its truth.
5. Each contributor may vote once per attempt. A vote is eligible only when the contributor's fixed contribution is nonzero. Quorum is participation of at least 50% of all eligible contributed ETH. The milestone passes only if yes weight is strictly greater than no weight. A missed quorum fails that attempt.
6. The creator has 30 days to submit evidence for the current milestone and 7 days for voting. A failed first vote gives one retry and resets that milestone's tally. A failed second vote or a missed submission deadline halts the campaign and makes remaining funds refundable. Deadline actions are permissionless so no creator can keep the campaign pending forever. Evidence and votes must be submitted strictly before their deadlines.
7. An approved milestone creates a claimable amount for the creator. The creator withdraws it separately. It is removed from contributor-refundable funds when approved, regardless of when it is withdrawn.
8. If funding fails, the refund pool is all contributions. If a later milestone fails, the pool is `totalRaised - totalApprovedMilestoneAllocations`. Each contributor can claim `floor(refundPool × theirContribution / totalRaised)`, using the fixed pool and denominator. Rounding dust stays in escrow; it is never reassigned based on claim order.
9. A creator may cancel only before the first contribution. After funding starts there is no administrator pause, upgrade, or emergency power that can block refunds. Timeouts provide the recovery path.
10. Every value-changing action is enforced by the contract, using pull claims, checks-effects-interactions, and reentrancy protection. Frontend and backend checks are not security controls.

## Phase 0 — Architecture and foundation

- Maintain these approved rules consistently in architecture and threat-model documents.
- Create npm workspaces, root scripts, pinned compatible dependencies, lockfile, `.gitignore`, `.env.example`, and beginner-friendly README.
- Configure only a local Hardhat development chain. Do not add application behavior in this foundation phase.
- Keep secrets out of Git; `.env.example` contains placeholders only.

**Exit check:** clean install from lockfile; local chain starts using README commands; no application code or credentials added.

## Phase 1 — Contracts

- Build a factory and a separate escrow contract per campaign. Escrow code and rules cannot be changed by an administrator.
- Implement the approved funding, deadline, milestone, evidence, voting, release, cancellation, timeout, and refund rules.
- Emit events needed to rebuild the backend projection.
- Use ETH integers (`uint256` wei) on-chain; never floating-point calculations.

**Exit check:** unit and integration tests cover all states and boundary times; fuzz/property sequences and invariants cover accounting, voting, and claims; no double claim or over-release is possible in tested scenarios.

## Phase 2 — Database, API, evidence, and indexer

- Create a Prisma schema for chain/deployment identity, canonical blocks, raw events, campaign and milestone projections, contribution/vote summaries, and indexer checkpoints.
- Store every wei quantity as a canonical decimal string in SQLite. Parse to `bigint` for arithmetic. Never persist or calculate ETH amounts as floating-point values.
- Implement a read API and local evidence storage. Restrict inputs, CORS, upload size/type, and request rate. Protect uploads with a nonce-based, domain- and chain-bound wallet sign-in session; on-chain contract rules remain the authority.
- Index logs idempotently. Use a stable event identity and update the event row, projection, and checkpoint in one SQLite transaction.
- Verify block hashes; on reorganization or local chain reset, roll back to a common ancestor and replay. Namespace local deployments by chain ID plus genesis/deployment identity. Provide a full rebuild command.

**Exit check:** duplicate ingestion changes no row counts; a simulated reorg/reset is recovered by replay; wei values round-trip exactly; database projections can be rebuilt from chain events.

## Phase 3 — Frontend and wallet integration

Implement these routes:

- `/` — introduction and recent campaigns.
- `/campaigns` — searchable campaigns and status filters.
- `/campaigns/new` — creation form and milestone schedule review.
- `/campaigns/:address` — campaign terms, contribution, milestones, evidence, voting, activity, release/refund actions.
- `/dashboard` — connected user's contributions, votes, and claimable refunds.
- `/learn` — beginner explanation of escrow and campaign lifecycle.
- `*` — not-found page.

Use Wagmi/Viem for direct contract reads and wallet transactions. Generate/share ABI and local deployment information from the contract workspace; do not hand-maintain divergent copies. Treat API results as a rebuildable, potentially stale read projection.

Every transaction flow must show: review; wallet confirmation; submitted transaction; mined receipt or revert; and indexer updated. Cover disconnected wallet, wrong network, user rejection, RPC/API failure, stale index, loading, empty, error, and success states. The user must not see “complete” merely because a transaction was submitted.

Responsive layouts must work at phone and desktop widths. The landing scene is decorative, lazy-loaded, reduced-motion aware, and has a static SVG fallback. The core interface remains usable if WebGL is unavailable.

**Exit check:** Playwright completes a local-chain campaign flow at 375×812 and 1440×900; core actions remain usable with 3D disabled and reduced motion enabled.

## Phase 4 — Verification and security review

- Contract unit/integration tests; generated property sequences; fuzz and invariant checks; API/indexer tests; frontend component tests; browser end-to-end tests.
- Test deadline boundaries, creator restrictions, duplicate/late votes, reentrant and reverting recipients, missed milestones, failed funding, partial-release refunds, claim order permutations, rounding, duplicate logs, reorganization, and chain reset.
- Run Slither and dependency audit. Review findings manually; record versions, exact commands, results, and remaining limitations.
- Fix and retest findings. Test success does not prove security.

**Exit check:** every planned suite has an actual recorded result; no unresolved critical/high finding lacks explicit written rationale; all behavior in report matches verified code.

## Phase 5 — Academic deliverables

- Complete report: abstract, introduction/problem, objectives/scope, background, requirements, architecture/design, implementation, testing/evaluation, security, limitations, conclusion/future work, references, and appendices as required by the institution.
- Number every figure, diagram, and table; provide a caption and reference each in report text. Keep a figure/table index for review.
- Prepare **exactly six** presentation slides with these required titles: (1) Title, (2) Problem Statement, (3) Solution, (4) Technology Used, (5) System Working, (6) Conclusion and Future Scope. Fit architecture/lifecycle into Solution; demonstration, testing, and security into System Working; verified outcomes and limitations into the conclusion. Do not add a seventh slide.
- Prepare a beginner learning guide that explains setup, key code/functions, important decisions, and how to reproduce the demo.
- Prepare individual viva material with at least 20 project-specific questions, plain-language answers, and likely follow-up questions tied to the actual implementation and results.

**Exit check:** deck has exactly six slides; numbered visuals are cross-referenced; report/results agree with test records; viva and learning notes describe the final project accurately.

## Learning sequence

Learn terminal and Git basics, JavaScript/TypeScript, HTTP and APIs, React, Ethereum transactions/events, Solidity and tests, then indexing and full workflows. Explain important code and decisions as they are introduced; do not substitute generated code for understanding.
