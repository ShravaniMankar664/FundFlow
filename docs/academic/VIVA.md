# FundFlow Individual Viva: 100 Questions and Answers

Each answer has a plain explanation, a formal viva response, and a FundFlow example. Align any claim about execution with the current `PROJECT_STATUS.md` and rerun logs; the application is a local prototype, not professionally audited.

## Introduction and problem

1. **What is FundFlow?** Simple: A local Ethereum crowdfunding demo that releases money in stages. Formal: It combines independent escrow contracts, milestone evidence commitments, weighted contributor voting and refunds. Example: A campaign for a community garden releases allocations after milestone votes.
2. **What problem does it address?** Simple: Contributors may want more visibility into how funds are released. Formal: FundFlow encodes staged release and participation rules into an inspectable contract. Example: funds remain escrowed pending milestone approval.
3. **Does it claim every crowdfunding site is unsafe?** Simple: No. Formal: The project addresses a specific accountability problem and does not generalize about all platforms. Example: established services may already provide other safeguards.
4. **What is the project objective?** Simple: Demonstrate transparent campaign escrow and governance. Formal: Implement a local workflow for campaign creation, funding, voting, release, and refunds. Example: follow a campaign from factory deployment to withdrawal.
5. **Who uses it?** Simple: Creators and contributors. Formal: Creators define campaigns and submit evidence; contributors fund and vote. Example: the creator cannot vote using self-contributed funds because creator contributions are forbidden.

## Blockchain fundamentals

6. **What is a blockchain?** Simple: A shared, ordered record updated by network rules. Formal: It is a replicated ledger whose transactions are validated by consensus. Example: FundFlow transaction receipts are recorded on the local chain.
7. **What is decentralization?** Simple: No single website operator controls every computer maintaining the chain. Formal: Control and verification are distributed among network participants, with degree depending on the network. Example: this prototype uses one local development node, so it does not demonstrate public decentralization.
8. **Why blockchain here?** Simple: It lets users inspect enforced money rules. Formal: Smart contracts make financial state transitions publicly verifiable on-chain. Example: a creator withdrawal must satisfy escrow state, regardless of what SQLite says.
9. **What can blockchain not guarantee?** Simple: It cannot make a campaign honest or successful. Formal: It executes coded rules but cannot independently validate off-chain facts. Example: a photo hash cannot prove construction happened.
10. **What is a transaction?** Simple: A signed request to change chain state. Formal: It invokes contract code and, once included, yields a receipt and logs. Example: clicking Contribute requests a wallet-signed ETH transfer.

## Ethereum, wallet and ETH

11. **What is Ethereum?** Simple: A programmable blockchain platform. Formal: Ethereum-compatible execution runs smart-contract bytecode and records state changes. Example: FundFlow contracts are Solidity contracts run by an EVM-compatible local chain.
12. **Why use Ethereum tooling?** Simple: Solidity and wallets have a mature ecosystem. Formal: The EVM model supports transparent contract execution and widely available client libraries. Example: Wagmi/Viem connect the React app to the local chain.
13. **What is ETH?** Simple: Ethereum's native currency. Formal: ETH pays for execution and can be transferred as contract value. Example: campaign contributions are ETH.
14. **What is wei?** Simple: The smallest ETH unit. Formal: One ETH equals 10^18 wei; contracts use integer arithmetic. Example: database amounts are decimal wei strings.
15. **What is a wallet?** Simple: Software that controls an account key and approves transactions. Formal: It signs messages and transactions for an address. Example: the local browser wallet signs a contribution.

## Solidity and contracts

16. **What is Solidity?** Simple: A language for EVM contracts. Formal: Solidity compiles contract source into EVM bytecode. Example: `FundFlowEscrow.sol` defines contribution and refund functions.
17. **What is a smart contract?** Simple: A program whose rules run on-chain. Formal: Contract code executes deterministically when transactions call it. Example: `claimRefund` calculates the eligible payment.
18. **Why use a contract instead of only a database?** Simple: A database records; a contract can enforce payments. Formal: A web server can be changed by its operator, while on-chain contract state transitions are independently checked against deployed code. Example: backend cannot authorize a withdrawal.
19. **What is an immutable schedule?** Simple: Milestone shares cannot be edited later. Formal: Schedule parameters are set at deployment and stored in escrow. Example: allocations must total 10,000 basis points.
20. **What is a revert?** Simple: A rejected transaction that does not apply its requested state change. Formal: A Solidity error aborts execution and rolls back state. Example: creator contribution reverts.

## Factory and escrow

21. **What is the factory pattern?** Simple: One contract creates campaign contracts. Formal: `CampaignFactory` deploys and catalogs independent `FundFlowEscrow` instances. Example: `createCampaign` returns a new escrow address.
22. **Why independent escrow instances?** Simple: Campaign money and state are separated. Formal: Each deployment has its own balance, lifecycle, and contribution mappings. Example: a refund failure in one campaign does not change another campaign's ledger.
23. **What does the factory store?** Simple: The list of campaign escrow addresses. Formal: It tracks campaign addresses and creator-specific lists and emits `CampaignCreated`. Example: the explorer reads `campaignAt`.
24. **Who controls an escrow?** Simple: Its rules control money; there is no admin upgrade key. Formal: Creator-only functions are narrowly scoped; no privileged pause or upgrade path exists after funding starts. Example: anyone can finalize funding after the deadline.
25. **What is escrow?** Simple: Money held until agreed conditions are met. Formal: The campaign contract holds ETH and permits withdrawal/refund only in specified states. Example: milestone allocation becomes claimable following approval.

## Campaign creation and contributions

26. **What is set at campaign creation?** Simple: Goal, deadline, metadata commitment, and milestones. Formal: Factory arguments initialize a new escrow with validated terms. Example: title and allocation arrays are passed to `createCampaign`.
27. **Why validate milestone totals?** Simple: Shares must account for the whole campaign. Formal: Basis-point allocations must sum exactly to 10,000. Example: 60% plus 40% is valid.
28. **Can a creator contribute?** Simple: No. Formal: `contribute` rejects the creator address to avoid creator-funded voting weight. Example: creator attempts revert with `CreatorCannotContribute`.
29. **When are contributions accepted?** Simple: Before the deadline. Formal: `contribute` requires Funding state and `block.timestamp < deadline`. Example: contribution at/after deadline fails.
30. **Is reaching the goal enough to close funding?** Simple: No, funding stays open to the deadline. Formal: The goal is a minimum; anyone finalizes after deadline. Example: more contributors can join after goal is reached.

## Milestones and evidence

31. **What is a milestone?** Simple: A planned stage of campaign work and funding. Formal: An ordered allocation with title, basis points and contract status. Example: planning then construction.
32. **Who submits evidence?** Simple: The creator. Formal: `submitEvidence` is creator-only for the current milestone within its submission period. Example: creator commits a digest and reference.
33. **What does the contract store about evidence?** Simple: A digest and reference. Formal: It emits `EvidenceSubmitted` and records the attempt's hash/reference. Example: the digest can be compared to file bytes.
34. **What is a cryptographic hash?** Simple: A fingerprint of bytes. Formal: SHA-256 maps evidence bytes to a fixed-length digest; a changed file should have a different digest. Example: modified PDF produces NO MATCH.
35. **Does hash match prove truth?** Simple: No. Formal: It establishes byte integrity against a committed digest, not authenticity or real-world truth. Example: a matching image could still be misleading.

## Voting and quorum

36. **Who may vote?** Simple: Contributors with positive contributions. Formal: Vote weight is the contributor's fixed amount recorded at funding finalization. Example: a 2 ETH contributor has 2 ETH weight.
37. **Can a person vote repeatedly?** Simple: Not within one attempt. Formal: `hasVoted` is keyed by milestone, attempt and voter. Example: second vote on same attempt reverts.
38. **What is weighted voting?** Simple: Vote influence follows contributed ETH. Formal: Each vote adds the voter's contribution to yes or no tally. Example: 3 ETH has three times the weight of 1 ETH.
39. **What is quorum?** Simple: Minimum participation needed for a valid decision. Formal: At least 50% of total eligible contribution weight must participate. Example: if 10 ETH is eligible, 5 ETH participation meets quorum.
40. **Is quorum the same as approval?** Simple: No. Formal: Quorum measures turnout; approval separately requires yes weight strictly greater than no. Example: 5 ETH participate with 2.5 yes/2.5 no: quorum met, approval fails.

## Voting outcomes and releases

41. **How long is voting open?** Simple: Seven days. Formal: Vote window is `VOTING_WINDOW = 7 days`; votes are accepted strictly before its end. Example: late votes revert.
42. **Can voting finish early?** Simple: Yes, when remaining non-voters cannot change the outcome. Formal: The contract resolves only when the decision is mathematically decisive after quorum. Example: overwhelming approval with remaining weight unable to reverse it.
43. **What happens after a failed first attempt?** Simple: One retry is allowed. Formal: Tally resets and another evidence submission window begins. Example: creator can submit a revised attempt.
44. **What happens after two failed attempts?** Simple: Campaign halts and remaining funds become refundable. Formal: `_halt` freezes progression and fixes the refund pool/denominator. Example: contributor claims proportional share.
45. **How are funds released?** Simple: Approved milestone allocation becomes creator-claimable. Formal: resolution updates `creatorClaimable`; creator later calls withdrawal. Example: vote approval and ETH transfer are separate transactions.

## Refunds and math

46. **What happens if goal is missed?** Simple: contributors may reclaim their contributions. Formal: post-deadline failed funding halts with refund pool equal to total raised. Example: each contribution's proportional share equals their contribution, modulo arithmetic dust.
47. **How are later refunds calculated?** Simple: Share of remaining pool by contribution. Formal: floor(refundPool × contribution / totalRaised), with fixed denominator. Example: 1 of 10 ETH contribution receives one tenth of pool.
48. **Why fixed denominator?** Simple: Claim order must not change entitlement. Formal: Refund denominator is frozen at halt to make claims order-independent. Example: first claimant cannot reduce another's formula.
49. **What is rounding dust?** Simple: Tiny leftover wei from rounding down. Formal: Integer division floors each claim; dust remains in escrow and is not reassigned. Example: three equal shares may not divide a pool evenly.
50. **Why avoid floating point?** Simple: It can lose exact digits. Formal: ETH accounting uses integer wei on-chain and decimal strings in SQLite. Example: JS `number` is not used for large wei balances.

## Frontend

51. **What is React?** Simple: A way to build interactive pages from components. Formal: React renders UI from state and reusable components. Example: campaign detail displays contract reads.
52. **What is TypeScript?** Simple: JavaScript with type checks. Formal: Static types catch many data-shape mistakes before runtime. Example: wallet addresses use typed hex strings.
53. **What is Vite?** Simple: Development server and build tool. Formal: It serves and bundles the React application. Example: `npm run dev:web` starts local frontend.
54. **What does Wagmi do?** Simple: Connects React UI to wallets and chain hooks. Formal: It manages account, connector, contract read and write state. Example: wallet connection button.
55. **What does Viem do?** Simple: Ethereum client utilities. Formal: It encodes/decodes contract calls and handles typed chain data. Example: parse/format ETH values.

## Backend and database

56. **What is an API?** Simple: A defined way for programs to ask each other for data/actions. Formal: HTTP routes accept validated requests and return responses. Example: evidence upload route.
57. **What is Express?** Simple: A Node framework for web routes. Formal: It composes middleware and endpoint handlers. Example: API creates the Express app.
58. **What is SQLite?** Simple: A database stored in a local file. Formal: It provides relational persistence without a separate database server. Example: campaign projections and evidence metadata.
59. **What is Prisma?** Simple: A typed layer for database access. Formal: Prisma schema defines models and generates client methods. Example: `CampaignDraft` model.
60. **Is database authoritative for ETH?** Simple: No. Formal: It is a rebuildable cache/projection; escrow contract state governs funds. Example: stale database cannot authorize withdrawal.

## Authentication and evidence storage

61. **How does wallet login work?** Simple: Wallet signs a one-time login message. Formal: API validates address, domain, URI, chain and expiry before creating a session. Example: evidence upload requires authenticated creator.
62. **Why use a nonce?** Simple: Prevent reusing an old signature. Formal: Single-use random nonce provides replay resistance. Example: consumed nonce cannot sign in again.
63. **What is CSRF?** Simple: A trick that causes a logged-in browser to submit an unwanted request. Formal: Cross-site request forgery protections bind state-changing requests to a token. Example: upload requires CSRF token.
64. **How are uploads constrained?** Simple: Limited size and accepted types. Formal: API checks content signatures, caps upload at 5 MiB and generates random filenames. Example: arbitrary path is not accepted.
65. **What verifies creator authority for evidence upload?** Simple: API checks wallet against escrow creator. Formal: It reads on-chain campaign ownership; final evidence submission still requires creator's signed chain transaction. Example: API cannot submit evidence as creator.

## Events and indexing

66. **What is a contract event?** Simple: A log emitted by a transaction. Formal: Events are indexed off-chain to support history/search. Example: `ContributionReceived` records amount and contributor.
67. **Why index events?** Simple: Faster searchable history. Formal: Scanner converts immutable chain logs into database projections. Example: explorer activity feed.
68. **What is idempotency?** Simple: Repeating the same operation has no extra effect. Formal: Stable deployment/transaction/log identity suppresses duplicate event writes. Example: rescanning a log does not duplicate it.
69. **What is a checkpoint?** Simple: The last block successfully scanned. Formal: Cursor enables restart from known progress. Example: scanner resumes after API restart.
70. **What is a reorganization?** Simple: Chain history changes to a different valid branch. Formal: A node may replace recent blocks, invalidating prior logs. Example: indexer must rollback projections and replay canonical logs.

## Security

71. **What is reentrancy?** Simple: A called recipient calls back before a payment finishes. Formal: Reentrant execution can exploit incomplete state updates. Example: attacker contract tries nested refund.
72. **How does FundFlow mitigate reentrancy?** Simple: Update state before sending and guard payment calls. Formal: Pull payments, checks-effects-interactions and OpenZeppelin guard reduce reentrant claim risk. Example: `hasClaimedRefund` is set before ETH call.
73. **What is least privilege?** Simple: Give each actor only needed permissions. Formal: Creator-only methods and permissionless timeout actions constrain authority. Example: backend has no withdrawal role.
74. **Why permissionless finalization?** Simple: Creator cannot keep others waiting. Formal: Anyone can trigger deadline outcomes, removing creator as liveness dependency. Example: failed fundraising can be finalized by a contributor.
75. **Does passing tests mean secure?** Simple: No. Formal: Tests cover selected cases but cannot prove absence of vulnerabilities; no independent audit has been conducted. Example: local suite does not establish production readiness.

## Testing

76. **What is a unit test?** Simple: Checks one behavior. Formal: It asserts expected function outcomes under controlled conditions. Example: creator contribution rejection.
77. **What is an integration test?** Simple: Checks parts working together. Formal: It exercises multiple components across their boundary. Example: browser wallet and factory transaction.
78. **What is an end-to-end test?** Simple: Drives user-visible workflow. Formal: Browser automation tests the application as a user. Example: Playwright campaign creation.
79. **Why test deadline boundaries?** Simple: One second can change permissions. Formal: Time comparisons `<` and `>=` require boundary assertions. Example: contribution before versus at deadline.
80. **How test refund arithmetic?** Simple: Compare exact wei outcomes and orders. Formal: Verify fixed denominator, floor rounding, no duplicate claims and dust. Example: varied contributors claim in different sequences.

## Limitations and future work

81. **What is the largest limitation?** Simple: This is local, not production-ready. Formal: No public deployment or independent professional audit; some integrations remain incomplete. Example: event scanner/reorganization recovery status must be checked in status file.
82. **What is Sybil resistance?** Simple: Preventing one person from using many identities. Formal: Contribution-weighted voting does not identify beneficial owners. Example: multiple wallets may participate.
83. **Can a large donor dominate voting?** Simple: Yes, weight follows contribution. Formal: The governance model intentionally weights by funds and therefore concentrates influence. Example: 6 ETH outweighs 4 ETH.
84. **Why not add a DAO token?** Simple: It adds complexity outside current requirements. Formal: Approved architecture uses ETH contribution weight and avoids separate governance token. Example: no token contract exists.
85. **What future work is sensible?** Simple: Improve reliability and usability. Formal: Complete reorg-aware indexing, metadata verification, accessibility and independent audit planning. Example: replay projection after local chain reset.

## Practical walkthrough and difficult questions

86. **Trace a contribution from click to contract.** Simple: UI asks wallet, wallet signs, chain runs escrow. Formal: React calls Wagmi write hook; Viem encodes `contribute`; wallet submits; receipt confirms. Example: ETH value reaches campaign escrow.
87. **Why wait for receipt?** Simple: Submitted does not mean completed. Formal: Receipt distinguishes pending transaction from mined outcome. Example: success UI appears after confirmation.
88. **What happens if API is offline?** Simple: Contract actions can still operate if wallet/RPC works. Formal: API supports off-chain services but does not control contract rules. Example: direct contribution remains possible.
89. **What if SQLite is deleted?** Simple: Off-chain projection must be rebuilt. Formal: Chain history is the source for reconstructible event projections; drafts/evidence bytes are separate off-chain data. Example: campaign event history can be replayed when scanner exists.
90. **Could the creator fake evidence?** Simple: Yes, hash does not prove truth. Formal: Contract records commitment; contributors assess claim and vote. Example: misleading photo can still be committed.
91. **Could backend steal campaign ETH?** Simple: It has no contract permission to do so. Formal: Contract gates transfer functions, and backend authorization cannot override them. Example: only creator withdraws approved claimable value.
92. **What if creator disappears?** Simple: Deadline can halt campaign and enable refunds. Formal: Permissionless overdue finalization provides a bounded recovery path. Example: anyone triggers overdue submission halt.
93. **Why separate approval and withdrawal?** Simple: Voting records entitlement; creator later claims it. Formal: Pull-based withdrawals isolate payment failures and avoid loops over recipients. Example: one recipient failure does not block others.
94. **What is checks-effects-interactions?** Simple: Check rules, update state, then call outside code. Formal: This ordering reduces reentrancy risk during external transfers. Example: claim flag updates before sending ETH.
95. **Why is local chain used?** Simple: Safe repeatable demo with valueless ETH. Formal: Hardhat provides deterministic development environment without public funds. Example: chain ID 31337.
96. **What if local chain restarts?** Simple: Its state resets. Formal: Redeploy factory and synchronize deployment identity before app use. Example: rerun `npm run deploy:local`.
97. **Why no public deployment?** Simple: Project is not audited and user scope is local. Formal: Deployment to public networks and real funds are explicitly out of scope. Example: all demo actions use local test accounts.
98. **What did you personally learn?** Simple: How UI, contracts and backend fit together. Formal: The project demonstrates boundaries between wallet signatures, contract authorization, and rebuildable off-chain data. Example: trace one UI action through receipt and event.
99. **What would you change after review?** Simple: Fix evidence integration and indexing, then independent review. Formal: Prioritize correctness and recoverability before adding features. Example: implement and test scanner replay/reorg behavior.
100. **Summarize FundFlow in one answer.** Simple: It holds contributions in separate contracts and releases stages after contributor votes. Formal: FundFlow is a local Ethereum milestone-escrow prototype with immutable allocation rules, contribution-weighted governance and proportional refund paths. Example: a campaign progresses from funding to evidence, vote and withdrawal.
