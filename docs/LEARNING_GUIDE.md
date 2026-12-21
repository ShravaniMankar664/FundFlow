# FundFlow Beginner Learning Guide

This guide follows the project from the blockchain outward. Read the listed files while running FundFlow locally. The project is an educational demonstration and has not had an independent security audit.

## 1. Start with the whole system

FundFlow has three main parts:

1. **Smart contracts** hold simulated ETH and enforce campaign rules.
2. **The web application** connects a wallet and lets people read data or request contract transactions.
3. **The API and SQLite database** provide off-chain metadata and a rebuildable display projection. They are not allowed to decide who gets ETH.

The factory creates a separate escrow contract for every campaign. This gives each campaign its own balance and lifecycle. Start with [ARCHITECTURE.md](ARCHITECTURE.md), then inspect `contracts/contracts/CampaignFactory.sol` and `contracts/contracts/FundFlowEscrow.sol`.

## 2. Blockchain basics

A blockchain is a shared ledger maintained by a network of computers. Ethereum-compatible chains execute programs called smart contracts. A transaction asks the network to run a contract function; the result and emitted events become part of the chain history.

FundFlow uses a local Hardhat chain, not a public Ethereum network. Hardhat supplies test accounts and valueless test ETH. Start a node with `npm run dev:chain` and deploy only to that node with `npm run deploy:local`.

**Viva explanation:** FundFlow uses a contract because the contract can enforce escrow, voting, release and refund rules without asking the website operator to approve payments.

## 3. ETH, wei and wallets

ETH is divided into wei: one ETH is exactly `10^18` wei. Smart contracts use integers, so FundFlow stores on-chain money as integer wei. The database stores wei as decimal strings; JavaScript floating-point numbers are not safe for large exact values.

A wallet holds cryptographic keys and signs transactions. A private key authorizes control of an account and must never be shared. Wallet connection only tells a website which account is selected; a signature is needed to prove control for backend login. FundFlow's local browser demo uses injected wallets and the local chain.

**Viva explanation:** Wallet connection is not the same as authentication. A malicious website must not be allowed to claim another person's address just by sending it in an API request.

## 4. Solidity and the escrow lifecycle

Solidity is the programming language used for FundFlow's contracts. The factory creates a `FundFlowEscrow` for each campaign. Each escrow stores the creator, goal, deadline, immutable milestone schedule, contribution totals, voting state and refund accounting.

Follow these functions in `FundFlowEscrow.sol`:

- `contribute`: accepts ETH before the deadline and records the sender's contribution.
- `finalizeFunding`: anyone can call it after the deadline; it decides success or enables a full refund.
- `submitEvidence`: the creator commits a digest and an off-chain reference for the current milestone.
- `vote`: eligible contributors vote with weight equal to their contribution.
- `finalizeVote`: anyone can resolve a vote after its window. Less than 50% participation cannot pass.
- `finalizeOverdueSubmission`: anyone can halt a campaign whose creator missed the submission deadline.
- `withdrawCreatorFunds` and `claimRefund`: separate pull payments that users call themselves.

The `hasVoted` mapping prevents a second vote during the same attempt. When a first attempt fails, the next attempt has fresh tallies. A second failed attempt halts the campaign.

## 5. Events and evidence hashes

An event is a public log emitted by a contract. Events help a backend build a searchable display history. They do not replace contract storage when a transaction needs to make a financial decision.

A cryptographic hash is a short fingerprint of file bytes. Changing one byte normally produces a different fingerprint. FundFlow stores a file after authenticated upload, commits its SHA-256 digest and reference from the creator's wallet, then reads the live milestone commitment for `/verify`. A match proves that those file bytes match the committed digest; it does **not** prove the file is truthful or the project work happened.

## 6. Reentrancy and safe payments

Reentrancy occurs when a contract sends ETH to another contract and that receiver calls back before the first operation has finished. FundFlow uses OpenZeppelin's `ReentrancyGuard` for payment functions and follows checks-effects-interactions: mark a refund claimed or zero a withdrawal before sending ETH. The malicious receiver test in `contracts/test/FundFlowEscrow.test.ts` exercises a nested refund attempt.

This is one defense, not proof that the full application is secure. The project has not received a professional audit.

## 7. Hardhat and testing

Hardhat compiles Solidity, runs a local chain and executes contract tests. Run `npm run test:contracts` for contract behavior. The tests advance local block time to check exact deadline boundaries and exercise success and failure paths.

The API uses Vitest and Supertest. The browser suite uses Playwright and Chromium. Run `npm test` for the current API, contract and browser suites. Tests only verify the cases written; they do not prove absence of bugs.

## 8. React, TypeScript and wallet integration

React builds the interface from reusable components. TypeScript adds checks about the shapes of data. Wagmi manages wallet state and contract reads/writes; Viem encodes calls and formats exact ETH values.

In `apps/web/src/ui/App.tsx`, inspect `Explore`, `Detail`, `Create`, and `Dashboard`. The `useReadContract` hooks read contract state. `useWriteContract` asks the wallet to sign a transaction. `useWaitForTransactionReceipt` distinguishes a submitted transaction from a mined transaction. A transaction button must only send after the user clicks it.

## 9. API, authentication and database

The Express API validates request bodies and uses an EIP-4361-compatible wallet-signature flow. A random single-use nonce prevents replaying an old sign-in. The server checks the message's domain, URI, chain, wallet and expiry, then sets an HTTP-only session cookie. A CSRF token protects state-changing requests.

Prisma defines the SQLite tables in `prisma/schema.prisma`. `CampaignDraft` is off-chain metadata; `Deployment`, `Block` and `ChainEvent` support chain indexing. The event store is in `apps/api/src/indexer/store.ts`, the scanner in `apps/api/src/indexer/scanner.ts`, and replay-derived projections in `apps/api/src/indexer/projector.ts`. Run `npm run index:scan` to catch up, `npm run index:verify` to compare projections with escrow reads, or `npm run index:reset` to clear local index records and reconstruct them. The reorg E2E test rewinds a local block containing a campaign-creation event and checks its orphan projection is removed. See the [30-topic beginner path](LEARNING_PATH_30_TOPICS.md) for an analogy, code example, and viva response for each requested technology concept.

## 10. What to say in the viva

Be precise about limits:

- The contract controls escrowed ETH; SQLite does not.
- Contributor voting is contribution-weighted, so large contributors have more influence. Sybil resistance is not solved.
- A 50% participation quorum prevents a small turnout from approving a milestone, but it cannot force contributors to participate.
- Evidence hashing checks file integrity, not truth. Real-world progress is an oracle problem.
- ETH price volatility, gas fees, privacy, legal questions and contract bugs remain practical risks.
- FundFlow is local-only and must not be described as production-secure or financially audited.

## Suggested study order

1. Read the repository [README](../README.md) and [ARCHITECTURE](ARCHITECTURE.md).
2. Trace one contribution through `contribute` and the campaign detail page.
3. Trace one vote through `vote`, the `VoteCast` event and the tests.
4. Read refund accounting and explain why the denominator stays fixed.
5. Read `apps/api/src/auth.ts` and explain nonce, signature, cookie and CSRF roles.
6. Run the test suite and describe one success and one failure case.
