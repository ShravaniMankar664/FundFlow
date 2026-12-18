# FundFlow Project Report

**Official title:** *FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum*  
**Student:** [Student name] · **Course:** [Course] · **College:** [College] · **Supervisor:** [Supervisor] · **Academic year:** [Year]

> Submission draft. Replace bracketed placeholders with verified details and apply any additional college template requirements. No certificate, signature, approval, screenshot, or test result is invented. For document styling, use Times New Roman, 12 pt body, 16 pt bold main headings, 14 pt bold subheadings, 1.5 spacing, justified paragraphs, numbered headings, and bottom page numbers.

## Certificate template

This is to certify that [Student name] has completed the project titled “[Official title]” under my supervision during [period]. This template becomes valid only after review and signature by authorized college personnel.

Supervisor: [Name/signature] · Head of Department: [Name/signature] · Date: [Date]

## Declaration

I, [Student name], declare that this report describes my project work and identifies material used from other sources. I will replace this draft with the declaration required by [College] and sign only after checking its requirements.

## Acknowledgement

[Add a student-written acknowledgement. Include names only with permission.]

## Abstract

FundFlow is a local Ethereum application prototype for milestone-based crowdfunding. A factory deploys an independent ETH escrow for each campaign. A creator sets a funding goal, deadline, and ordered milestone schedule. After successful funding, the creator commits an evidence digest and reference for the current milestone. Contributors vote with weight based on their contributions. At least half of eligible contributed weight must participate, and approval requires yes weight to exceed no weight. Approved allocations become claimable by the creator. Failed fundraising and halted milestone processes enable proportional refund claims. The React application uses Wagmi and Viem to read contract state and request wallet transactions. An Express API supports wallet sessions, campaign drafts, and local evidence storage; Prisma and SQLite hold off-chain records and indexing data. The contract, rather than the database, is authoritative for campaign money. Tests cover core contract lifecycle and accounting, API authentication and storage rules, and browser flows. This version is a local academic prototype, is not independently audited, and is not suitable for real funds. A matching evidence hash checks file-byte integrity, not the truth of the file's claims.

## Contents

1. Introduction
2. Existing and Proposed Systems
3. Requirements
4. System Design
5. Implementation
6. Testing and Results
7. Security and Limitations
8. Conclusion and Future Scope
9. References
Appendix A. Figures and genuine screenshots
Appendix B. Test cases

## List of Figures

Figure 1.1 System Architecture; Figure 1.2 Use-Case Diagram; Figure 1.3 DFD Level 0; Figure 1.4 DFD Level 1; Figure 1.5 ER Diagram; Figure 1.6 Smart-Contract Architecture; Figure 1.7 Campaign State Diagram; Figure 1.8 Milestone Activity Diagram; Figure 1.9 Milestone Voting Sequence; Figure 1.10 Refund Sequence; Figure 1.11 Evidence Verification Sequence. Genuine application images are separately labeled in Appendix A.

## List of Tables

Table 6.1 Actual Verification Record; Table B.1 Test Cases.

## 1. Introduction

### 1.1 Background

Crowdfunding allows many people to support a project. The timing and conditions under which collected money is released matter to both the creator and contributors. A milestone escrow divides the funding process into stages so that each release follows a recorded decision.

### 1.2 Problem statement

Contributors may have limited visibility into release decisions, and all-at-once distribution can make staged accountability harder. FundFlow studies how fixed milestones, contributor participation, and refund rules can be enforced transparently. This is a focused project problem, not a claim that every existing platform has these weaknesses.

### 1.3 Motivation

The project combines blockchain programming with a practical workflow: campaign creation, escrow, evidence commitment, voting, release, and refunds. It also demonstrates how a normal web application can support a blockchain application without becoming the authority for money.

### 1.4 Objectives

1. Deploy a factory that creates isolated campaign escrow contracts.
2. Enforce ETH contributions, deadlines, milestone voting, release, and refunds in Solidity.
3. Provide a wallet-connected React interface.
4. Provide API sessions, evidence storage, campaign drafts, and a rebuildable SQLite index.
5. Test the main successful and failure paths and document limitations accurately.

### 1.5 Scope

The current scope is local Ethereum-compatible development only, ETH-only contributions, one factory and one escrow per campaign, fixed milestone allocations, contribution-weighted voting, and pull-based release/refund transactions. No public-chain deployment, real money, token, DAO, professional audit, or real-world evidence oracle is included.

## 2. Existing and Proposed Systems

### 2.1 Existing approaches

Crowdfunding services differ in custody, transparency, release policy, and governance. This report does not generalize across all providers. A conventional database can record a decision, but an operator-controlled application can also be responsible for applying it.

### 2.2 Proposed system

FundFlow keeps contract-controlled ETH in a separate escrow, fixes the milestone schedule at campaign creation, lets eligible contributors vote with their recorded contribution weights, and makes contract state publicly readable. The API stores application metadata and evidence files, while SQLite stores rebuildable history and projections.

### 2.3 Feasibility

**Technical:** the project uses Solidity, Hardhat, React, TypeScript, Wagmi, Viem, Express, Prisma, and SQLite.  
**Operational:** a local development node and injected wallet are enough for the demonstration.  
**Economic:** local test ETH has no monetary value; fees and public-network operational costs are outside this prototype.  
**Schedule:** the core lifecycle and editable report/presentation exist; full indexer projection materialization, rendered diagram assets, and a few integration acceptances remain incomplete as stated in `PROJECT_STATUS.md`.

## 3. Requirements

### 3.1 Functional requirements

Creators create campaigns, set goals/deadlines/milestones, submit evidence, and withdraw approved amounts. Contributors fund campaigns, vote, and claim eligible refunds. Anyone can finalize funding after the deadline, finalize an ended vote, or trigger an overdue halt. The API authenticates wallet ownership for protected metadata/evidence operations.

### 3.2 Non-functional requirements

Financial rules must be deterministic, integer-based, and contract-enforced. Interface operations must show wallet confirmation and transaction result. API inputs must be validated and rate limited. Evidence uploads must have bounded size/type and server-generated filenames. Money in SQLite must be decimal wei strings. The application must clearly describe the local-only scope and evidence-hash limitations.

### 3.3 Hardware requirements

A development computer capable of running Node.js 22, a browser with an injected Ethereum wallet, and sufficient memory for Hardhat and Chromium. Exact minimum hardware was not benchmarked; do not claim a measured requirement.

### 3.4 Software requirements

Ubuntu/WSL or a compatible development environment, Node.js 22, npm 10, Git, browser, and the dependencies pinned in `package-lock.json`. Versions and startup commands are in `README.md`.

## 4. System Design

### 4.1 Architecture

The browser uses a wallet for signed transactions and direct contract reads. The factory creates independent escrows. Express handles authenticated off-chain operations. SQLite is a disposable projection/cache; the chain remains the source of financial truth. Figure 1.1 summarizes these trust boundaries.

### 4.2 Technology stack

Solidity and the EVM implement escrow rules; Hardhat compiles and runs the local chain; React, TypeScript, and Vite implement the interface; Wagmi and Viem connect the wallet and contracts; Express and Zod implement HTTP routes and validation; Prisma and SQLite hold off-chain data; Vitest, Hardhat's Node test runner, and Playwright provide automated checks.

### 4.3 Smart-contract architecture

`CampaignFactory.sol` creates a new `FundFlowEscrow` for each campaign and emits `CampaignCreated`. Each escrow stores its creator, goal, deadline, immutable metadata hash and milestone schedule, contributions, voting state, claimable amount, and refund accounting. There is no proxy or post-funding administrator pause.

### 4.4 Contract lifecycle

Funding remains open until the deadline. Anyone may finalize after the deadline. If total raised is below goal, the escrow halts and enables full proportional refunds. Otherwise, contributor weights and the denominator are fixed. The creator submits evidence for the current milestone, eligible contributors vote once per attempt, and approval advances sequentially. Two failed attempts or missed submission deadlines halt the campaign. Figures 1.6–1.8 show contract responsibilities and lifecycle.

### 4.5 Voting and quorum

Vote weight equals the contributor's ETH contribution. Quorum is met at `ceil(totalEligibleWeight / 2)`. A milestone passes only when quorum is met and yes weight is strictly greater than no weight. The contract can resolve early only when the remaining non-voters cannot change the outcome. This rule does not prevent large contributors from having more influence.

### 4.6 Release and refund accounting

Milestone allocations use basis points over total raised; integer remainder goes to the last milestone. Approved allocations become claimable by the creator, then are withdrawn through a separate pull transaction. A failed campaign has a refund pool equal to total raised. A later halt has a pool equal to total raised minus approved allocations. Each contributor can claim `floor(refundPool × contribution / totalRaised)`. The denominator and pool are fixed, so claiming order does not redistribute rounding dust.

### 4.7 Backend architecture

Express applies security headers, CORS restrictions, JSON size limits, and rate limiting. Wallet authentication uses a nonce, signed message, domain/URI/chain/expiry checks, an HTTP-only session, and CSRF checks. Draft metadata is canonicalized and hashed. Before publication, the API verifies that the escrow was emitted by the configured factory and that creator and on-chain metadata hash match the signed-in draft; public metadata reads repeat those checks. Local evidence uploads are size- and type-checked, named randomly, hashed with SHA-256, and checked against the on-chain creator before acceptance.

### 4.8 Database design

Prisma defines deployment identity, block checkpoints, raw chain logs, campaigns, milestones, contributions, votes, drafts, and evidence metadata. Monetary fields are decimal strings in wei. SQLite can be rebuilt; it does not authorize contract transactions. Figure 1.5 shows the principal relations.

### 4.9 Frontend architecture

The React app contains landing, campaign explorer, campaign detail, creation wizard, wallet dashboard, learning page, and evidence verification routes. Wagmi exposes account and contract hooks; Viem encodes contract reads/writes and precise ETH values. The landing includes a lazy-loaded React Three Fiber WebGL scene with a central vault, contributor/milestone nodes, animated fund tokens, reduced-motion support, and an SVG fallback when WebGL initialization fails.

### 4.10 User roles

The creator defines the campaign and submits evidence, but cannot contribute to their own campaign. Contributors contribute, vote, and claim refunds. Permissionless callers may trigger time-based finalization. The API checks identity for off-chain actions but cannot override contract rules.

### 4.11 Use case and data-flow diagrams

Figure 1.2 shows the user interactions; Figures 1.3 and 1.4 show the context-level and detailed data flows. These are design diagrams, not test evidence.

## 5. Implementation

### 5.1 Smart contracts

The escrow uses explicit state checks, contribution-weighted voting, OpenZeppelin `ReentrancyGuard` on value transfers, checks-effects-interactions, pull claims, and full-precision `Math.mulDiv` for allocations/refunds. Events provide an auditable history for off-chain indexing.

### 5.2 Backend and evidence

The API provides authentication, drafts, factory/creator/hash-verified campaign metadata publication and reads, and local evidence upload/read paths. Evidence references are stored off-chain; the contract commits a bytes32 digest and reference. SHA-256 matching identifies byte changes, not truth. File storage and database are local and not production-grade distributed services.

### 5.3 Event indexing status

The API has an event-store layer and a local scanner that checks chain/deployment identity, scans factory and discovered escrow events, records block hashes including empty blocks, and rolls back raw logs after a detected reorganization. The scanner is a raw event/checkpoint foundation; complete campaign/milestone/contribution/vote projection materialization, read APIs, and full reset/rebuild acceptance tests remain unfinished. Do not describe the projection as complete.

### 5.4 Frontend and wallet

The UI reads financial state from contracts and asks the wallet to sign user-triggered transactions. It reports pending and receipt states. For a demonstration, the user must connect to chain 31337, and the local factory deployment record must match the running local chain.

## 6. Testing and Results

### 6.1 Test strategy

Contract tests exercise campaign setup, deadline boundaries, successful/failed funding, quorum, duplicate votes, retries, timeout, sequential release, reentrancy-related refund callback, proportional refunds, and rounding dust. API tests cover sessions, drafts, evidence validation, exact wei, and event-store behavior. Browser tests exercise navigation, campaign creation, local wallet connection, mobile menu, and evidence hash comparison.

### 6.2 Actual verification record

On 18 December 2026 in the current workspace, the following checks were run:

| Table 6.1 — Check | Result |
|---|---|
| `npm run compile:contracts` | Passed; Hardhat reported no contracts needed recompilation. |
| `npm run test:contracts` | 9 passing. |
| `npm run test --workspace @fundflow/api` | 17 tests passed across 6 files. |
| `npm test --workspace @fundflow/e2e` | 8 passed, including local wallet campaign creation, signed metadata draft/publication, verified public detail, evidence hash comparison, and screenshot capture; local chain, factory, and API were running. |
| `npm run typecheck` | Passed. |
| `npm run build:web` | Passed; Vite emitted a browser externalization warning for `node:worker_threads` imported by `ox/tempo`; the lazy WebGL chunk is 242 KB gzipped and exceeds Vite's uncompressed default chunk warning threshold. |
| `npm audit --omit=dev` | 0 production vulnerabilities. |
| Local scanner runs | One browser-test chain run indexed through block 4 with 3 raw events and 3 campaigns discovered; a fresh deployment scan indexed through deployment block 1 with 0 campaign events. |
| Screenshot capture | 1 Playwright capture workflow passed and produced genuine local screenshots. |

The final eight-test Playwright run includes the screenshot-capture workflow. A full audit still has development dependency findings; the production-only audit does not cover them.

### 6.3 Unverified tests

No independent security audit was performed. Slither, full property/invariant testing, API-to-chain end-to-end evidence submission, full campaign projection replay/rebuild, simulated reorganization against a mock chain, responsive accessibility audit, and public-network operation have not been verified.

## 7. Security and Limitations

### 7.1 Security controls

The contract uses immutable campaign rules, creator restrictions, deadlines, fixed contribution weights, bounded milestone count, exact integer accounting, pull payments, reentrancy protection, and no privileged post-funding pause. The API uses signed wallet authentication, CSRF protection, input validation, security headers, rate limits, file content checks, size limits, and random disk names.

### 7.2 Limitations

This is a local prototype, not audited and not suitable for real funds. A local node does not demonstrate public network decentralization. Contribution-weighted voting gives larger contributors more power and does not solve Sybil attacks. The chain cannot verify physical-world progress. Hash matching checks file integrity only. SQLite and evidence files are local. The raw indexer is not yet a complete rebuildable projection. Gas pricing, ETH volatility, privacy, legal compliance, and operational recovery require future work.

## 8. Conclusion and Future Scope

FundFlow demonstrates how an Ethereum-style smart contract can enforce escrowed campaign funding, staged contributor voting, releases, and proportional refunds. It also shows the division between on-chain financial authority and off-chain application data. Future work includes finishing the event materializer and rebuild/reorg suite, integrating evidence verification against the on-chain commitment in one complete browser/API flow, accessibility review, and independent professional security review. Public deployment would require a separate approval and review process.

## 9. References

1. Solidity documentation, https://docs.soliditylang.org/ (accessed [date]).
2. Ethereum developer documentation, https://ethereum.org/developers/ (accessed [date]).
3. Hardhat documentation, https://hardhat.org/docs (accessed [date]).
4. OpenZeppelin Contracts documentation, https://docs.openzeppelin.com/contracts/5.x/ (accessed [date]).
5. React documentation, https://react.dev/ (accessed [date]).
6. Vite documentation, https://vite.dev/guide/ (accessed [date]).
7. Wagmi documentation, https://wagmi.sh/ (accessed [date]).
8. Viem documentation, https://viem.sh/ (accessed [date]).
9. Express documentation, https://expressjs.com/ (accessed [date]).
10. Prisma documentation, https://www.prisma.io/docs (accessed [date]).
11. SQLite documentation, https://www.sqlite.org/docs.html (accessed [date]).
12. React Three Fiber installation and React compatibility, https://r3f.docs.pmnd.rs/getting-started/installation (accessed [date]).

## Appendix A. Figures and genuine screenshots

The Mermaid sources in `docs/academic/diagrams/FIGURES.md` are numbered Figures 1.1–1.11. Genuine Playwright screenshots are stored in `presentation/screenshots/`. The screenshot route, viewport, and local nature should accompany each figure caption. Do not call a diagram a screenshot.

## Appendix B. Test cases

| Table B.1 — ID | Scenario | Expected behavior | Evidence |
|---|---|---|---|
| TC-01 | Creator contributes | Revert | Contract test |
| TC-02 | Contribution at/after deadline | Revert | Contract boundary test |
| TC-03 | Funding below goal at deadline | Halt and enable full refund | Contract test |
| TC-04 | Vote below quorum | Attempt fails | Contract test |
| TC-05 | Duplicate vote in an attempt | Revert | Contract test |
| TC-06 | First failed milestone vote | One retry remains and tallies reset | Contract test |
| TC-07 | Second failed attempt | Campaign halts and refunds become available | Contract test |
| TC-08 | Sequential approved milestones | Creator claimable amounts accrue in order | Contract test |
| TC-09 | Refund calculation with remainder | Fixed denominator; dust remains in escrow | Contract test |
| TC-10 | Unauthorized/invalid evidence upload | Request rejected | API tests |
| TC-11 | Campaign creation from local wallet | Transaction receipt shown | Playwright test |
| TC-12 | Evidence file hash matches | MATCH shown with limitation explanation | Playwright test |
