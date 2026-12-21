# FundFlow Individual Presentation Script

**Suggested duration: 7–9 minutes.** Replace bracketed identity fields with verified details.

## Slide 1 — Title (30 seconds)
Good morning. My project is FundFlow: *A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum*. I am [student name], studying [course] at [college]. I will show how campaign money can be held in a separate smart contract and released in stages after contributor voting.

## Slide 2 — Problem (60 seconds)
A crowdfunding campaign can involve uncertainty about how funds are used after collection. FundFlow focuses on transparent release rules and contributor participation. This is not a claim that every existing platform lacks safeguards. Our specific question is: can the release of escrowed contributions follow rules that contributors can inspect and the contract enforces?

## Slide 3 — Solution (75 seconds)
A creator defines a goal, deadline and milestone schedule. Contributors send ETH to that campaign's independent escrow. After successful funding, the creator submits an evidence reference and file digest for the current milestone. Contributors vote using their contribution amounts as voting weight. At least half of eligible weight must participate, and approval requires yes weight to exceed no weight. A failed fundraising campaign or halted milestone process enables proportional refunds under the contract's fixed accounting rules.

## Slide 4 — Technology (60 seconds)
Solidity implements the factory and escrow contracts. Hardhat compiles and runs them on a local Ethereum development chain. React, TypeScript and Vite provide the website. Wagmi and Viem connect the website to the wallet and contract. Express provides API routes, while Prisma and SQLite support off-chain records. The database is a rebuildable projection; the contract remains the authority for money.

## Slide 5 — System working and demonstration (3–4 minutes)
I will demonstrate the running local application. First, I connect a local test wallet and confirm the local chain. I create a campaign, review its goal, deadline and allocation schedule, then explicitly confirm the wallet transaction. I show the resulting escrow address and contribute test ETH from another account. After the funding deadline, anyone can finalize funding. The creator submits evidence; a contributor checks the file digest and votes. Once the vote passes, the creator separately withdraws the approved amount. For the failure path, I use a separate local campaign and show the contract's refund eligibility and proportional calculation. These accounts and ETH exist only on the local test chain.

The evidence digest detects whether file bytes match the committed digest. It cannot prove that a document is truthful or that real-world work was completed. The local demo illustrates contract behavior; it is not a production deployment.

## Slide 6 — Conclusion (60 seconds)
FundFlow demonstrates isolated escrow, staged release, contribution-weighted voting and on-chain refund rules. Its main limitation is that real-world evidence still requires human judgment, and contribution-weighted voting gives larger contributors more influence. This version is a local academic prototype, not audited or suitable for real funds. Future work could add durable sessions, production-grade evidence/indexing operations, accessibility testing, property-based testing, and independent security review. Thank you; I am happy to answer questions.

## Demonstration timing and recovery

| Time | Action | Recovery |
|---|---|---|
| 0:00–0:30 | Show landing page and local-chain notice | If chain is unavailable, explain and show the recorded architecture diagram. |
| 0:30–1:00 | Connect local wallet; verify chain ID 31337 | Switch network; never enter a real wallet secret. |
| 1:00–1:45 | Create campaign and confirm transaction | Use a pre-created local campaign if time is short. |
| 1:45–2:15 | Show explorer and campaign details | Refresh after receipt confirmation. |
| 2:15–2:45 | Contribute from a second local account | Confirm selected account is not campaign creator. |
| 2:45–3:15 | Show evidence and voting UI | Explain that deadlines may be advanced on local chain for rehearsal. |
| 3:15–3:45 | Show verification and transaction activity | Explain hash match limitation. |
| Optional | Demonstrate halted campaign refund | Use a separate pre-seeded campaign to avoid waiting through long deadlines. |

## Rehearsal checklist

- Start local chain, deploy factory, migrate database, start API and web app.
- Confirm the wallet is connected to chain 31337 and has local test ETH.
- Rehearse both successful and failed campaign paths with separate test accounts.
- Keep transaction hashes and addresses ready; never claim unrun actions succeeded.
- If a live step fails, explain the intended rule and distinguish it from verified results.

## Live demonstration checklist

1. Open a terminal at `/home/shravani/code/FundFlow`; check Node/npm versions from the README.
2. Terminal 1: run `npm run dev:chain` and keep the local Hardhat node open.
3. Terminal 2: run `npm run deploy:local`; confirm it reports chain 31337.
4. Terminal 3: run `cp -n .env.example .env` if `.env` does not already exist, then run `npm run db:generate`, `npm run db:migrate`, and `npm run dev:api`.
5. Terminal 4: run `npm run dev:web`; open the printed local URL.
6. Connect a local test wallet; verify it is on FundFlow Local (31337). Never enter a seed phrase into the app.
7. Create a campaign, review the goal/deadline/allocation, click the transaction action, approve in the local wallet, and wait for the receipt.
8. Use another local account to contribute. Show the resulting amount from the escrow contract.
9. On a rehearsed campaign with a near deadline, finalize funding, upload/commit evidence as the creator, vote as contributors, finalize the vote if needed, and withdraw the approved allocation.
10. Use a separate rehearsed failure campaign to show refund eligibility and claim behavior. Do not wait through a 30-day/7-day live timeline during the viva.
11. Open `/verify`, compare a file with its digest, then explain that a match proves byte integrity only.
12. Open the campaign activity view and explain that its API is a rebuildable projection; use `npm run index:verify` to compare indexed values with live escrow reads.
13. Show the genuine campaign detail screenshot or live indexed activity, and state that the app uses simulated local ETH and is not audited.

**Recovery:** if local state is reset, rerun `npm run deploy:local`. If time is short, use screenshots from `presentation/screenshots/` and clearly distinguish them from the live demonstration.
