# FundFlow Project Synopsis

**Title:** FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum  
**Student:** [Student name] · **Course:** [Course] · **College:** [College] · **Supervisor:** [Supervisor]

## Abstract

FundFlow is a local Ethereum application prototype for milestone-based crowdfunding. A factory deploys an independent ETH escrow for each campaign. After a creator submits a file digest and reference for a milestone, eligible contributors vote with weight equal to their campaign contribution. At least 50 percent of eligible contribution weight must participate, and a milestone passes only when yes weight exceeds no weight. Successful allocations become claimable by the creator. Failed fundraising or halted milestone progress enables proportional refund claims. A React application interacts with the contracts through a wallet. An Express API provides signed wallet sessions and local evidence storage; Prisma and SQLite support off-chain records and raw event indexing. The blockchain is authoritative for money. This is a local educational prototype, not audited or suitable for real funds. A matching evidence digest checks file bytes, not whether a real-world claim is true.

## Problem statement

Contributors may have limited visibility into campaign release decisions, while all-at-once distribution can make staged accountability harder. FundFlow explores whether campaign terms, milestone approvals, sequential releases, and failure refunds can be governed by explicit rules that contributors can inspect.

## Objectives

- Build a factory that creates isolated campaign escrows.
- Enforce contribution, voting, release, and refund rules on-chain.
- Build a responsive wallet-connected web application.
- Provide API authentication, campaign draft support, and bounded local evidence handling.
- Index raw chain events into a rebuildable local data store.
- Test key contract, API, and browser behavior and explain the limits accurately.

## Proposed methodology

1. Creator supplies the goal, deadline, metadata commitment, and milestone allocations.
2. The factory deploys an independent escrow with immutable campaign rules.
3. Contributors send ETH before the deadline; creator self-funding is rejected.
4. Anyone finalizes funding after the deadline. A failed goal enables full proportional refunds.
5. For a funded campaign, the creator submits a digest/reference for the current milestone.
6. Contributors vote once per attempt using fixed contribution weights; 50 percent participation quorum and strict yes-over-no approval apply.
7. Approval makes the current allocation claimable. A failed first attempt permits one retry; a second failure or missed submission halts the campaign.
8. Refund claims use a fixed pool and total-raised denominator; integer division dust remains in escrow.
9. API and SQLite support off-chain metadata, evidence bytes, and raw logs without becoming the financial authority.

## Technology

Solidity, OpenZeppelin, Hardhat 3, React 19, TypeScript, Vite, Wagmi, Viem, React Three Fiber, Three.js, Express, Zod, Prisma, SQLite, Vitest, Supertest, and Playwright.

## Current results

On 18 December 2026, the local checks passed: 9 contract tests, 17 API tests, 8 browser tests, workspace typecheck, contract compilation, and the production web build. Browser tests include signed campaign metadata publication and a verified public detail read. The production-only npm audit reported zero vulnerabilities. The full development audit reports 12 high-severity Hardhat/Zod dependency paths. The raw event scanner was exercised on a local chain; full materialized projections, reset/reorg replay acceptance tests, and the complete browser/API/contract evidence flow remain unfinished.

## Scope and limitations

Local simulated ETH only. No public deployment, independent audit, real-world progress oracle, Sybil resistance, or production file hosting. Evidence hash equality establishes byte integrity only. Contribution-weighted voting gives larger contributors more influence. The interface includes a lazy WebGL scene and static SVG fallback; the scene is illustrative and not used to authorize actions.

## Conclusion and future work

FundFlow demonstrates separate contract escrows, sequential milestone decisions, and contract-enforced proportional refunds. Future work is to finish projection materialization and rebuild/reorg testing, test upload-to-commit-to-verification end to end, perform an accessibility review, and obtain independent security review before any consideration of real funds.
