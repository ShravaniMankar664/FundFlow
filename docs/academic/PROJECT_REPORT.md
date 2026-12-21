# FundFlow Project Report

**Official title:** *FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum*
**Student:** [Student name] · **Course:** [Course] · **College:** [College] · **Supervisor:** [Supervisor] · **Academic year:** [Year]

**Submitted towards partial fulfilment of the requirements for:** [Degree/programme]

**University:** [University] · **Department:** [Department]
**Project guide:** [Verified guide name] · **Submission period:** [Verified period]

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

1. Synopsis
2. Technical Keywords
3. Introduction
4. Problem Definition and Scope
5. Software Requirement Specification
6. Detailed Design Document Using Appendix A and B
7. Project Implementation
8. Software Testing
References
Appendix A. Figures and genuine screenshots
Appendix B. Test cases

## List of Figures

Figure 5.1 — Use-Case Diagram
Figure 5.2 — DFD Level 0: Context Diagram
Figure 5.3 — DFD Level 1: Campaign Flow
Figure 5.4 — Entity Relationship Diagram
Figure 5.5 — Milestone Activity Diagram
Figure 5.6 — Campaign State Diagram
Figure 6.1 — System Architecture
Figure 6.2 — FundFlow Contract Class Diagram
Figure 6.3 — Smart-Contract Architecture
Figure 6.4 — Milestone Voting Sequence
Figure 6.5 — Refund Sequence
Figure 6.6 — Evidence Verification Sequence
Figures A.1–A.7 — Genuine local application screenshots in Appendix A.

## List of Tables

Table 4.1 — Hardware resources
Table 4.2 — Software resources
Table 5.1 — User profiles
Table 5.2 — Use cases
Table 5.3 — Data description
Table 8.1 — Actual verification record
Table B.1 — Test Cases.

## 1. Synopsis

### 1.1 Project Title

FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum.

### 1.2 Internal Guide

[Supervisor / internal guide — verified details not supplied.]

### 1.3 Problem Statement

Contributors need a clear way to inspect how campaign money is held and when it can be released. A project may need staged funding, while the creator and supporters need explicit rules for evidence, voting, failure, and refunds. FundFlow implements one local prototype of these rules in independent escrow contracts.

### 1.4 Abstract

FundFlow is a local Ethereum application prototype for milestone-based crowdfunding. A factory deploys an independent ETH escrow for each campaign. A creator sets a funding goal, deadline, and ordered milestone schedule. After successful funding, the creator commits an evidence digest and reference for the current milestone. Contributors vote with weight based on their contributions. At least half of eligible contributed weight must participate, and approval requires yes weight to exceed no weight. Approved allocations become claimable by the creator. Failed fundraising and halted milestone processes enable proportional refund claims. The React application uses Wagmi and Viem to read contract state and request wallet transactions. An Express API supports wallet sessions, campaign drafts, and local evidence storage; Prisma and SQLite hold off-chain records and indexing data. The contract, rather than the database, is authoritative for campaign money. Tests cover core contract lifecycle and accounting, API authentication and storage rules, and browser flows. This version is a local academic prototype, is not independently audited, and is not suitable for real funds. A matching evidence hash checks file-byte integrity, not the truth of the file's claims.

### 1.5 Goals and Objectives

1. Deploy a factory that creates an isolated escrow contract for each campaign.
2. Enforce funding deadlines, milestone voting, release, and proportional refunds in Solidity.
3. Provide a browser application that reads contract state and requests user-confirmed wallet transactions.
4. Support off-chain campaign metadata and evidence files without making the API authoritative for escrowed ETH.
5. Test and document successful and failure paths using the repository's local tools.

### 1.6 Relevant Mathematics Associated with the Project

Let `G` be the campaign goal, `R` total ETH raised, `cᵢ` contributor `i`'s contribution, and `bⱼ` milestone `j`'s allocation in basis points. Configuration requires `Σbⱼ = 10,000`. For ordinary milestones the allocation is `floor(R × bⱼ / 10,000)`; the final milestone receives the integer remainder so allocations sum to `R`.

The voting quorum is `ceil(W / 2)`, where `W` is the fixed total eligible contribution weight after successful funding. A milestone passes only when participation weight is at least the quorum and `yesWeight > noWeight`. For a fixed refund pool `P`, a contributor's claim is `floor(P × cᵢ / R)`. The contract uses integer arithmetic and full-precision multiplication/division; amounts are represented in wei, not floating-point values.

### 1.7 System Inputs, Outputs, and Conditions

Inputs include campaign title/description metadata, goal, deadline, milestone titles and allocations; ETH contributions; evidence bytes and their SHA-256 digest/reference; votes; wallet signatures; and chain events. Outputs include factory/escrow addresses, contract state, funding and milestone status, indexed activity, verification match/mismatch results, claimable allocations, and refund eligibility.

Success conditions are valid campaign deployment, correct escrow accounting, valid voting transitions, verifiable event projections, and correct release/refund eligibility under contract rules. Failure conditions include invalid configuration, rejected or reverted transactions, unavailable chain/API, invalid or mismatched evidence bytes, missed milestones, failed funding, or an indexer unable to reconcile its projection. These conditions describe the local application, not a production service-level guarantee.

## 2. Technical Keywords

### 2.1 Area of Project

FundFlow is an educational decentralized application for milestone-based crowdfunding and escrow. It combines an Ethereum-compatible smart-contract workflow with a React web interface and an off-chain API/indexing layer. The prototype does not claim to replace regulated payment services or verify real-world project outcomes.

### 2.2 Technical Keywords

- **Blockchain and EVM:** a replicated state machine and execution environment used here through a local Hardhat chain.
- **Smart contract:** Solidity code that enforces campaign, voting, escrow, release, and refund rules.
- **Factory pattern:** a contract that creates independent `FundFlowEscrow` instances.
- **Escrow:** contract-controlled ETH associated with one campaign and governed by its configured lifecycle.
- **Consensus:** local transaction ordering is supplied by the development node; this project does not test public-network consensus or decentralization.
- **Cryptography:** wallet signatures authenticate API sessions; SHA-256 evidence digests check file-byte integrity; Keccak-256 commits canonical campaign metadata.
- **Wallet and transaction:** the browser requests user confirmation and observes receipts; it does not hold contract authority.
- **Milestone and contributor-weighted voting:** fixed allocation stages whose decisions use contribution weights and a participation quorum.
- **Event indexing:** canonical chain logs are checkpointed and replayed into a rebuildable SQLite projection.
- **API, database, frontend, and backend:** Express and Prisma/SQLite support off-chain metadata, files, sessions, and readable history; React/TypeScript provides the interface.
- **Decentralization, interoperability, scalability, UI, and UX:** relevant design concepts, but public decentralization, production interoperability, and production-scale capacity are not claimed as verified outcomes.

## 3. Introduction

### 3.1 Background

Crowdfunding allows many people to support a project. The timing and conditions under which collected money is released matter to both the creator and contributors. A milestone escrow divides the funding process into stages so that each release follows a recorded decision.

### 3.2 Problem statement

Contributors may have limited visibility into release decisions, and all-at-once distribution can make staged accountability harder. FundFlow studies how fixed milestones, contributor participation, and refund rules can be enforced transparently. This is a focused project problem, not a claim that every existing platform has these weaknesses.

### 3.3 Motivation

The project combines blockchain programming with a practical workflow: campaign creation, escrow, evidence commitment, voting, release, and refunds. It also demonstrates how a normal web application can support a blockchain application without becoming the authority for money.

### 3.4 Objectives

1. Deploy a factory that creates isolated campaign escrow contracts.
2. Enforce ETH contributions, deadlines, milestone voting, release, and refunds in Solidity.
3. Provide a wallet-connected React interface.
4. Provide API sessions, evidence storage, campaign drafts, and a rebuildable SQLite index.
5. Test the main successful and failure paths and document limitations accurately.

### 3.5 Scope

The current scope is local Ethereum-compatible development only, ETH-only contributions, one factory and one escrow per campaign, fixed milestone allocations, contribution-weighted voting, and pull-based release/refund transactions. No public-chain deployment, real money, token, DAO, professional audit, or real-world evidence oracle is included.

### 3.6 Existing and Proposed Systems

#### 3.6.1 Existing approaches

Crowdfunding services differ in custody, transparency, release policy, and governance. This report does not generalize across all providers. A conventional database can record a decision, but an operator-controlled application can also be responsible for applying it.

#### 3.6.2 Proposed system

FundFlow keeps contract-controlled ETH in a separate escrow, fixes the milestone schedule at campaign creation, lets eligible contributors vote with their recorded contribution weights, and makes contract state publicly readable. The API stores application metadata and evidence files, while SQLite stores rebuildable history and projections.

#### 3.6.3 Feasibility

**Technical:** the project uses Solidity, Hardhat, React, TypeScript, Wagmi, Viem, Express, Prisma, and SQLite.
**Operational:** a local development node and injected wallet are enough for the demonstration.
**Economic:** local test ETH has no monetary value; fees and public-network operational costs are outside this prototype.
**Status:** core lifecycle, replayable campaign/event projections, evidence integration, and local browser acceptance flows are implemented. Twelve numbered diagrams have rendered SVG and PNG versions and are embedded in the editable DOCX report; seven genuine local application screenshots are included in its appendix. The PDF report and exactly-six-slide presentation are also generated from repository sources. This remains a local academic prototype and has not received an independent professional audit.

## 4. Problem Definition and Scope

### 4.1 Problem Statement

Campaign contributors need inspectable funding and release conditions, while creators need a staged process for requesting milestone allocations. This project tests whether explicit contract rules can make funding, voting, and refund transitions easier to inspect in a local prototype.

### 4.2 Goals and Objectives

The project goals are to create isolated campaign escrows, enforce a fixed milestone schedule, let contributors vote by recorded contribution weight, make approved amounts claimable, and provide proportional refunds in contract-defined failure states. The API and SQLite projection support application use and history, but do not decide who owns escrowed ETH.

### 4.3 Statement of Scope

Scope is limited to a local EVM development chain, ETH-denominated contributions, one factory and one independent escrow per campaign, a bounded fixed milestone schedule, contribution-weighted voting, pull-based withdrawal/refund, local wallet sessions, local evidence storage, and replayable projections. Public deployment, real funds, token support, legal identity checks, a real-world evidence oracle, production persistence, and an independent audit are excluded.

### 4.4 Major Constraints

Execution depends on the local RPC and matching deployment record. Users must use a compatible injected wallet on chain ID 31337. Solidity transaction execution has gas and block-time constraints. Campaign terms are fixed by contract rules, evidence bytes remain off-chain, sessions/nonces are in-memory, the database is local SQLite, and a scanner/API outage can delay history without changing contract authority. Contract and local provider limits have not been benchmarked for production traffic.

### 4.5 Methodology and Efficiency Issues

The implementation separates contract authority, user-facing interaction, off-chain files/metadata, and rebuildable event projections. Funding values are kept as integer wei strings outside the contract; the indexer checkpoints empty blocks, checks block hashes, rolls back orphaned history, and rebuilds derived records. This costs additional API/database reads and local storage, while avoiding a database projection becoming the source of financial truth. No throughput or gas-efficiency benchmark was performed.

### 4.6 Hardware Resources

The verified development environment is Ubuntu under WSL2 on the supplied machine. A measured minimum CPU, RAM, GPU, or storage specification has not been established. A normal development workstation able to run Node.js, a local EVM node, SQLite, Chromium, and an injected wallet is needed for this demonstration; the 3D scene has a fallback for unsupported WebGL.

**Table 4.1 — Hardware resources**

| Resource | Verified requirement or use | Measurement status |
|---|---|---|
| Development host | Ubuntu under WSL2 | Used for this review; Windows host model not recorded |
| CPU and memory | Must run the Node workspace, local chain, SQLite and browser | No minimum benchmark recorded |
| Graphics | Browser WebGL for the optional hero scene; SVG/CSS fallback is available | No GPU requirement benchmarked |
| Local storage | Dependencies, source, SQLite projection and off-chain evidence | No minimum capacity benchmarked |

### 4.7 Software Resources

**Table 4.2 — Software resources**

| Resource | Project use | Verified detail |
|---|---|---|
| Ubuntu / WSL2 | Local development environment | Current execution environment; other host configurations not benchmarked |
| Node.js and npm | Workspaces, scripts, API and frontend | Node 22.23.2 in this review; package lock is authoritative for dependencies |
| Hardhat | Contract compilation and isolated local chain | Local chain ID 31337 |
| Solidity / OpenZeppelin | Escrow and reentrancy protection | Versions pinned in contract workspace/package lock |
| React, TypeScript, Vite | Browser application | Versions pinned in web workspace/package lock |
| Wagmi and Viem | Wallet and EVM reads/writes | Installed versions checked in workspace dependency tree |
| Express, Prisma, SQLite | API, local evidence/index projections | Local SQLite; not production persistence |
| Chromium / Playwright | Browser and screenshot checks | Local Playwright Chromium available in this environment |

### 4.8 Expected and Actual Outcome

The intended outcome is a demonstrable local application that enforces campaign transitions in Solidity and presents accurate contract/API state. Current verification covers contract tests, API tests, a 12-test local browser suite recorded in the project, typechecking, build, and live empty-state route checks. Public-chain reliability, independent security review, scalability, and production availability remain unverified.

## 5. Software Requirement Specification

### 5.1 Introduction, Purpose, and Scope

This Software Requirement Specification describes the FundFlow local prototype and the boundaries between contracts, browser, API, wallet, and projection database. It is intended to guide implementation and evaluation of the actual academic build; it is not a production guarantee or a specification for land registration or payment processing.

The project developer is responsible for implementing the stated contract transitions, validating API inputs, maintaining the local build and tests, documenting limitations, and not representing local test ETH or evidence hashes as production assurance. Contract state is authoritative for funds; API and SQLite data are supporting off-chain records.

### 5.2 Usage Scenario and User Profiles

A creator connects an injected wallet on the configured local chain, enters campaign metadata, goal, deadline, and milestone allocations, reviews the fixed terms, signs a metadata-session message, and separately confirms a factory transaction. Contributors connect, inspect campaign state and terms, send ETH before the deadline, review submitted milestone evidence, and vote when eligible. The creator may claim an approved allocation; contributors may claim a refund when the escrow enables one. Anyone may trigger the time-based finalization or halt functions allowed by the contract.

**Table 5.1 — User profiles**

| User profile | Relevant actions | Preconditions and limits |
|---|---|---|
| Campaign creator | Create campaign; submit milestone evidence; withdraw approved allocation | Must use the connected creator wallet; cannot contribute to their own campaign; must satisfy the milestone submission window |
| Contributor | Contribute ETH; vote on eligible milestones; claim an enabled refund | Contribution must be recorded on-chain; one vote per attempt; refund only under contract conditions |
| Permissionless caller | Finalize funding, resolve an ended vote, or trigger an overdue halt | Only the contract's time/state checks authorize the transition; caller does not control escrowed funds |
| Local evaluator | Inspect routes, events, diagrams, and test outcomes | Uses a local chain and valueless local ETH; no public deployment is included |

### 5.3 Use Cases

**Table 5.2 — Use cases**

| Use case | Primary actor | Main result | Important condition |
|---|---|---|---|
| Create campaign | Creator | Factory deploys a campaign escrow with fixed terms | Wallet confirmation; valid goal, future deadline, metadata hash, and allocations totaling 10,000 bps |
| Fund campaign | Contributor | ETH and contribution weight are recorded | Before deadline; nonzero amount; creator is excluded |
| Submit milestone evidence | Creator | Digest/reference and vote window are committed | Active campaign, current milestone, creator, and submission window |
| Vote on milestone | Eligible contributor | Contribution-weighted vote is recorded | One vote per attempt; contract quorum and decision rules apply |
| Withdraw approved allocation | Creator | Claimable ETH is transferred | An allocation must be approved and claimable |
| Claim proportional refund | Contributor | Contract sends the eligible share | A fixed refund pool must be enabled and claim not already made |

Figure 5.1 shows the actual FundFlow use-case roles and interactions.

### 5.4 Data Model and Description

The chain stores campaign identity, terms, escrow balances, milestone states, contribution weights, votes, and claims. The API stores authenticated drafts and evidence-file metadata; SQLite stores deployment identity, block checkpoints, raw events, and rebuildable campaign projections. The database is not an authority for ETH or voting outcomes.

**Table 5.3 — Data description**

| Data object | Description | Authority / retention |
|---|---|---|
| Campaign and milestone | Address, creator, goal, deadline, allocations, lifecycle state and evidence commitment | Contract state is authoritative; projected copies are rebuildable |
| Contribution and vote | Wallet, exact wei amount/weight, event reference, milestone attempt | Contract state and canonical logs; projection is for reads |
| Campaign draft | Canonical off-chain metadata and metadata hash | Local API/SQLite; publication is checked against factory and escrow |
| Evidence file | File bytes, SHA-256, type, size, uploader and reference | Bytes and file metadata are local/off-chain; the contract stores a digest/reference |
| Deployment, block and event | Chain identity, block hashes, event payload and cursor | Local indexer checkpoint; replayable from the configured local chain |

Figure 5.2 presents the Level 0 context data flow. Figure 5.3 presents the Level 1 campaign flow. Figure 5.4 shows the SQLite projection relationships; it is an ER diagram, not the Solidity class diagram.

### 5.5 Functional Requirements

Creators create campaigns, set goals/deadlines/milestones, submit evidence, and withdraw approved amounts. Contributors fund campaigns, vote, and claim eligible refunds. Anyone can finalize funding after the deadline, finalize an ended vote, or trigger an overdue halt. The API authenticates wallet ownership for protected metadata/evidence operations.

### 5.6 Non-functional Requirements

Financial rules must be deterministic, integer-based, and contract-enforced. Interface operations must show wallet confirmation and transaction result. API inputs must be validated and rate limited. Evidence uploads must have bounded size/type and server-generated filenames. Money in SQLite must be decimal wei strings. The application must clearly describe the local-only scope and evidence-hash limitations.

### 5.7 Activity and State Models

Figure 5.5 shows milestone activity, including the submission decision, vote, retry, and halt paths. Figure 5.6 shows campaign state transitions for funding, activation, retries, completion, and halted/refund states. These diagrams describe contract behavior and do not claim a real-world evidence oracle.

### 5.8 Design Constraints

The wallet must be on chain ID 31337 for the local deployment. Campaign terms and transaction state are constrained by Solidity validation and available gas. Evidence bytes and metadata are off-chain. API availability, in-memory sessions, local SQLite, local disk evidence storage, and local RPC availability limit the prototype. There is no production identity, legal-compliance, oracle, disaster-recovery, or public-chain integration claim.

### 5.9 Software Interface Description

React uses Wagmi/Viem to read factory/escrow state and request explicit wallet-confirmed transactions. It sends authenticated metadata and evidence requests to the Express API. The API validates the wallet session and CSRF token, persists off-chain data in SQLite/local files, and verifies metadata commitments against the factory/escrow. The event scanner reads canonical logs and stores replayable projections. The front end displays financial state from contract reads and uses indexed data for activity/history.

## 6. Detailed Design Document Using Appendix A and B

### 6.1 Architecture

The browser uses a wallet for signed transactions and direct contract reads. The factory creates independent escrows. Express handles authenticated off-chain operations. SQLite is a disposable projection/cache; the chain remains the source of financial truth. Figure 6.1 summarizes these trust boundaries.

### 6.2 Technology stack

Solidity and the EVM implement escrow rules; Hardhat compiles and runs the local chain; React, TypeScript, and Vite implement the interface; Wagmi and Viem connect the wallet and contracts; Express and Zod implement HTTP routes and validation; Prisma and SQLite hold off-chain data; Vitest, Hardhat's Node test runner, and Playwright provide automated checks.

### 6.3 Smart-contract architecture

`CampaignFactory.sol` creates a new `FundFlowEscrow` for each campaign and emits `CampaignCreated`. Each escrow stores its creator, goal, deadline, immutable metadata hash and milestone schedule, contributions, voting state, claimable amount, and refund accounting. Figure 6.2 presents the contract classes and their factory-to-escrow relationship; Figure 6.3 shows their deployment boundary. There is no proxy or post-funding administrator pause.

### 6.4 Contract lifecycle

Funding remains open until the deadline. Anyone may finalize after the deadline. If total raised is below goal, the escrow halts and enables full proportional refunds. Otherwise, contributor weights and the denominator are fixed. The creator submits evidence for the current milestone, eligible contributors vote once per attempt, and approval advances sequentially. Two failed attempts or missed submission deadlines halt the campaign. Figures 5.5 and 5.6 show milestone activity and campaign state transitions.

### 6.5 Voting and quorum

Vote weight equals the contributor's ETH contribution. Quorum is met at `ceil(totalEligibleWeight / 2)`. A milestone passes only when quorum is met and yes weight is strictly greater than no weight. The contract can resolve early only when the remaining non-voters cannot change the outcome. Figure 6.4 shows the evidence and vote sequence. This rule does not prevent large contributors from having more influence.

### 6.6 Release and refund accounting

Milestone allocations use basis points over total raised; integer remainder goes to the last milestone. Approved allocations become claimable by the creator, then are withdrawn through a separate pull transaction. A failed campaign has a refund pool equal to total raised. A later halt has a pool equal to total raised minus approved allocations. Each contributor can claim `floor(refundPool × contribution / totalRaised)`. The denominator and pool are fixed, so claiming order does not redistribute rounding dust. Figure 6.5 shows the fixed-pool refund sequence.

### 6.7 Backend architecture

Express applies security headers, CORS restrictions, JSON size limits, and rate limiting. Wallet authentication uses a nonce, signed message, domain/URI/chain/expiry checks, an HTTP-only session, and CSRF checks. Draft metadata is canonicalized and hashed. Before publication, the API verifies that the escrow was emitted by the configured factory and that creator and on-chain metadata hash match the signed-in draft; public metadata reads repeat those checks. Local evidence uploads are size- and type-checked, named randomly, hashed with SHA-256, and checked against the on-chain creator before acceptance.

### 6.8 Database design

Prisma defines deployment identity, block checkpoints, raw chain logs, campaigns, milestones, contributions, votes, drafts, and evidence metadata. Monetary fields are decimal strings in wei. SQLite can be rebuilt; it does not authorize contract transactions. Figure 5.4 shows the principal relations.

### 6.9 Frontend architecture

The React app contains landing, campaign explorer, campaign detail, creation wizard, wallet dashboard, learning page, and evidence verification routes. The explorer reads campaign addresses and financial state directly from the local factory and escrow contracts, offers client-side name/address search, contract-state filters and funding/order sorting, and uses only API metadata that passes the existing on-chain verification check. The connected-wallet dashboard derives created/supported campaign counts and contribution totals from current escrow reads; it does not claim historical charts. Wagmi exposes account and contract hooks; Viem encodes contract reads/writes and precise ETH values. The landing includes a lazy-loaded React Three Fiber WebGL scene with a central vault, contributor/milestone nodes, animated fund tokens, reduced-motion support, and an SVG fallback when WebGL initialization fails.

### 6.10 User roles

The creator defines the campaign and submits evidence, but cannot contribute to their own campaign. Contributors contribute, vote, and claim refunds. Permissionless callers may trigger time-based finalization. The API checks identity for off-chain actions but cannot override contract rules.

### 6.11 Design diagrams

Figures 5.1–5.6 show use cases, data flows, data relationships, milestone activity, and contract state. Figures 6.1–6.6 show architecture, contract classes, contract deployment, voting, refunds, and evidence verification. These are design diagrams, not test evidence.

## 7. Project Implementation

### 7.1 Smart contracts

The escrow uses explicit state checks, contribution-weighted voting, OpenZeppelin `ReentrancyGuard` on value transfers, checks-effects-interactions, pull claims, and full-precision `Math.mulDiv` for allocations/refunds. Events provide an auditable history for off-chain indexing.

### 7.2 Backend and evidence

The API provides authentication, drafts, factory/creator/hash-verified campaign metadata publication and reads, and local evidence upload/read paths. Evidence references are stored off-chain; the contract commits a bytes32 digest and reference. SHA-256 matching identifies byte changes, not truth. Figure 6.6 shows the upload, commitment, retrieval, and browser comparison sequence. File storage and database are local and not production-grade distributed services.

### 7.3 Event indexing status

The scanner checks chain and deployment identity, records canonical factory and escrow logs plus block checkpoints (including empty blocks), detects reorganizations, rolls back orphaned logs, and rebuilds campaign, milestone, contribution, vote and refund projections. Projection API responses expose wei as decimal strings. A reconciliation command compares campaign and per-wallet contribution projections with live escrow reads. A local-chain E2E rewinds a campaign-creation block and verifies the orphan projection is removed. SQLite remains a rebuildable read model, not financial authority.

### 7.4 Frontend and wallet

The UI reads financial state from contracts and asks the wallet to sign user-triggered transactions. It reports pending and receipt states. The dashboard's created, supported and contributed summaries are derived from current escrow state; campaign event history is available through the indexed activity endpoint. For a demonstration, the user must connect to chain 31337, and the local factory deployment record must match the running local chain.

## 8. Software Testing

### 8.1 Types of tests performed

Contract tests exercise campaign setup, deadlines, failed funding, quorum, duplicate voting, retries, timeout, sequential release, reentrancy callback, proportional refunds and rounding. API tests cover sessions, drafts, evidence validation, exact wei, index replay and projection behavior. Browser tests cover local campaign creation, evidence upload/commit/retrieval and hash match/mismatch, vote and withdrawal, failed-campaign refund, projection API and reorganization rollback.

### 8.2 Actual verification record

On 20 December 2026 in the current workspace, the following scoped checks were run:

| Table 8.1 — Check | Result |
|---|---|
| `npm run db:validate`, `npm run db:generate`, `npm run db:migrate` | Passed after fixing root `.env` loading; the existing API database had no pending migrations. |
| `npm run test:contracts` | 9 passing. |
| `npm run test --workspace @fundflow/api` | 18 tests passed across 7 files. |
| `npm run typecheck` | Passed after environment and API loading changes. |
| `npm run build:web` | Passed after the final same-origin API proxy configuration. Existing Vite warnings: `node:worker_threads` browser externalization from `ox/tempo` and a large lazy WebGL chunk. |
| Local E2E (`npx playwright test --grep-invert 'capture genuine local application screens'`, from `tests/e2e`) | 12 passed with local chain/API and isolated temporary database/evidence paths. Covered campaign creation, evidence upload/commit/match/mismatch/vote/withdraw, failed-funding refund, reorg rollback, projection API and responsive/routes. |
| Explorer screenshot capture | Genuine zero-campaign empty state from the local application on chain 31337; no campaign was created for the capture. |

The E2E run used an injected test wallet, not a physical MetaMask extension, and does not establish public-network behavior. A current dependency audit was not performed in this verification pass.

### 8.3 Unverified tests

No independent security audit, Slither report, or property-based fuzz/invariant suite was performed. Public-network operation and a comprehensive accessibility audit are out of scope. The local integration tests do exercise evidence and index replay/reorganization behavior.

### 8.4 Security controls and limitations

#### 8.4.1 Security controls

The contract uses immutable campaign rules, creator restrictions, deadlines, fixed contribution weights, bounded milestone count, exact integer accounting, pull payments, reentrancy protection, and no privileged post-funding pause. The API uses signed wallet authentication, CSRF protection, input validation, security headers, rate limits, file content checks, size limits, and random disk names.

#### 8.4.2 Limitations

This is a local prototype, not audited and not suitable for real funds. A local node does not demonstrate public network decentralization. Contribution-weighted voting gives larger contributors more power and does not solve Sybil attacks. The chain cannot verify physical-world progress. Hash matching checks file integrity only. SQLite and evidence files are local. The projection is rebuildable from locally retained chain logs, but database availability, provider reliability, and production-scale recovery have not been evaluated. Gas pricing, ETH volatility, privacy, legal compliance, and operational recovery require future work.

### 8.5 Conclusion and Future Scope

FundFlow demonstrates how an Ethereum-style smart contract can enforce escrowed campaign funding, staged contributor voting, releases, and proportional refunds. It also shows the division between on-chain financial authority and off-chain application data. Future work includes persistent session/nonces, production-grade evidence storage and indexer operations, accessibility/performance audits, property-based testing, and independent professional security review. Public deployment would require a separate approval and review process.

## References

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

The editable Mermaid design sources are in `docs/academic/diagrams/FIGURES.md`. Twelve vector SVG renderings and PNG fallbacks, captioned as Figures 5.1–5.6 and 6.1–6.6, are embedded in this report and stored in `docs/academic/diagrams/rendered/`. Seven genuine local application screenshots are stored in `presentation/screenshots/` and captioned as Figures A.1–A.7. Figure A.2 is a genuine empty explorer state; no campaigns were seeded for its capture.

## Appendix B. Test cases

**Table B.1 — Test cases**

| Test ID | Test description | Input data | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| TC-01 | Reject malformed schedule and creator contribution | Invalid milestone schedule; creator calls `contribute` | Invalid schedule and creator funding revert | Both calls reverted in the contract suite | PASS |
| TC-02 | Enforce funding deadline and failed-goal refund | Contribution before and at deadline; goal not reached; finalize and claim | Before-deadline contribution accepted; boundary contribution rejected; eligible contributor can claim | Boundary and refund assertions passed | PASS |
| TC-03 | Approve and release at the quorum boundary | Successful campaign; votes represent exactly 50% of eligible weight; yes weight exceeds no | Vote passes, allocation becomes claimable, creator can withdraw | Contract test reached claimable state and completed withdrawal | PASS |
| TC-04 | Reject duplicate vote and fail closed below quorum | Same contributor votes twice; separate attempt lacks required participation | Duplicate reverts; under-quorum attempt does not release funds | Both conditions passed in contract tests | PASS |
| TC-05 | Prevent reentrant duplicate refund claim | Refund recipient callback attempts a second claim | Only one refund transfer succeeds | Callback re-entry was blocked | PASS |
| TC-06 | Bound failed-vote retries | First attempt fails, retry vote fails | One retry is allowed; second failure halts the campaign | Retry reset and halt assertions passed | PASS |
| TC-07 | Halt after missed evidence deadline | Creator does not submit by the retry submission deadline | Campaign halts under contract rules | Timeout test observed halted state | PASS |
| TC-08 | Release milestones sequentially | Successful campaign; approve each scheduled milestone in order | Each allocation is claimable in sequence; final approval completes campaign | Sequential release/completion assertions passed | PASS |
| TC-09 | Validate draft allocations and canonical metadata | Invalid allocation total 9,999 bps; valid total 10,000 bps split 2,500/7,500 | Invalid request returns 400; valid draft persists with matching canonical hash | API suite returned the expected validation and hash | PASS |
| TC-10 | Create campaign through the browser and verify metadata | Local wallet on chain 31337; 1 ETH goal; valid deadline and milestone | User confirms transaction; receipt and factory/escrow metadata verify | Local Playwright journey confirmed receipt and verified metadata | PASS |
| TC-11 | Commit, retrieve, and compare evidence bytes | Upload `milestone.txt`; submit digest; compare original bytes and modified bytes | Original matches; modified file does not match | Local E2E observed MATCH and NO MATCH and retrieved the committed file | PASS |
| TC-12 | Claim refund after failed local fundraising | 1 ETH goal; local contributor sends 0.5 ETH; deadline passes; finalize and claim | Contributor becomes eligible and can claim proportional refund | Local E2E confirmed `hasClaimedRefund` after the claim | PASS |
| TC-13 | Roll back an orphaned indexed campaign after chain rewind | Snapshot local chain; create campaign; scan; revert snapshot; rescan | Orphaned projection is removed and canonical cursor restored | Reorg E2E confirmed restored checkpoint and removed campaign | PASS |
| TC-14 | Verify indexed values retain exact wei representation | Query local indexed campaign and activity endpoints | Monetary values and block numbers are decimal integer strings | Projection API E2E validated strings and non-empty indexed events | PASS |
