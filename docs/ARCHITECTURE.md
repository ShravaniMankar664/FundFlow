# FundFlow Architecture

## Purpose and scope

FundFlow is an academic crowdfunding demonstrator. Contributors send ETH to an independent campaign escrow. The escrow releases scheduled amounts to the creator only after contributors approve milestone evidence. It is for a local simulated chain only: no public deployment, no real money, no DAO, no token, and no NFT system.

## System view

```mermaid
flowchart LR
  U[Creator or contributor] --> UI[React and Vite frontend]
  UI --> W[Wallet through Wagmi and Viem]
  W -->|reads and signed transactions| C[Local Hardhat EVM]
  C --> F[Campaign factory]
  F --> E1[Independent escrow per campaign]
  C -->|events and block hashes| I[Event indexer]
  I -->|transactional projections| DB[(SQLite through Prisma)]
  UI -->|search, activity, evidence| API[Express API]
  API --> DB
  API --> FS[Local evidence storage]
  UI -. critical status cross-check .-> C
```

The contract is the source of truth for campaign rules, balances, voting, releases, and refunds. SQLite is a rebuildable read projection. The frontend submits value-changing transactions directly through the wallet; the API does not submit, authorize, pause, or release contract funds.

## Contract architecture and approved rules

### Factory and independent escrow

The factory validates creation parameters, deploys a new escrow for each campaign, and emits the escrow address, goal, deadline, and canonical metadata hash. The escrow records its factory and immutable metadata hash. The backend canonicalizes draft metadata and calculates that hash; before publishing metadata it checks the creator, deployed escrow, and creation event against the stored draft. Each escrow has its own balance and accounting. It cannot be upgraded or reconfigured by a privileged owner; there is no global pause administrator. Factory deployment is intentionally straightforward rather than clone/proxy based because the independent contract is easier to explain and inspect.

### Funding and cancellation

- ETH only; no ERC-20 token support.
- Contributions are accepted exactly while `block.timestamp < deadline`.
- Anyone can finalize funding when `block.timestamp >= deadline`.
- The goal is a minimum, not a cap. Reaching it early does not close funding; contributions remain open until the deadline.
- Funding succeeds when total raised is at least the goal. If it fails, every contributor may claim their full contribution.
- The creator may cancel only before the first contribution. Once any contribution exists, no administrator pause, upgrade, or emergency action can block refunds. Timeouts provide a user-recoverable failure path.

### Milestone setup, evidence, and votes

- The creator supplies an ordered schedule at campaign creation with 1–10 milestones. Shares in basis points must sum to 10,000. The schedule cannot change after the first contribution.
- Milestone allocations are calculated from the final raised amount after funding closes. The last milestone receives the exact remainder caused by integer division.
- The creator cannot contribute to their own campaign. Contributor amounts and total eligible contribution are fixed when funding is finalized.
- Only the creator may submit one immutable evidence reference and `bytes32` content digest for the current milestone. Submission is due within 30 days of funding finalization, milestone approval, or a failed first vote. Submission is accepted strictly before the deadline; anyone can trigger the overdue halt at the deadline. The contract records the reference/digest and emits an event; it cannot determine whether the evidence is true or the work is complete.
- Each contributor with a nonzero fixed contribution may vote once per evidence attempt. Voting weight is that contribution. Quorum requires participation of at least 50% of total eligible contributed ETH. A milestone passes only when yes weight is strictly greater than no weight. If quorum is missed, the attempt fails. Voting is open for 7 days after evidence submission, with decisions finalized at or after the closing time; mathematically decisive outcomes may finalize earlier.
- A failed first vote opens one retry, resets that milestone's vote tally, and gives the creator a new 30-day submission window. A second failed vote halts the campaign and makes remaining funds refundable. Missing either submission deadline also halts the campaign. A campaign cannot remain pending forever.

### Releases, refunds, and accounting

An approved milestone creates a creator-claimable amount. The creator withdraws it separately. Approval moves the allocation out of the contributor refund pool even if the creator has not yet withdrawn it. Pull claims mean recipients claim independently; no campaign function loops through contributors.

- Funding failure refund pool: all contributions.
- Failure after one or more approved milestones: `totalRaised - totalApprovedMilestoneAllocations`.
- Each contributor can claim `floor(refundPool × theirContribution / totalRaised)`. The pool and denominator are fixed at failure; the calculation never uses the decreasing contract balance.
- Per-claim integer division can leave rounding dust. It remains in escrow and is not awarded according to claim order.
- All ETH amounts are `uint256` wei on-chain. Accounting uses integer arithmetic only.

Maintain separate liabilities for creator-claimable amounts and outstanding contributor refunds. On every external ETH call, update the caller's claim and global liability state first (checks-effects-interactions), then transfer; guard claim entry points against reentrancy. A reverting recipient must not block another user's claim.

## Evidence storage

For the local demonstration, evidence files are held in a local storage directory outside public static files. The API accepts only validated bounded file types and sizes, calculates a content digest, and returns a generated storage identifier. The creator submits the digest/reference to the escrow. The digest lets the app detect changed files; it does not prove truth or availability. Upload requests are rate-limited and use a short-lived session authenticated with a domain-, chain-, and nonce-bound wallet signature. Contract evidence submission still checks that the caller is the campaign creator.

## Backend, database, and event indexing

The Express API exposes read routes for campaign discovery, campaign detail, activity, health, and indexer status. Wallet-protected metadata and evidence operations write only off-chain records/files; the API never decides or performs a release/refund.

Prisma/SQLite holds:

- chain and local deployment identity (chain ID plus genesis/deployment identity);
- canonical block number/hash/parent hash;
- raw event log with chain/deployment, transaction hash, log index, block number/hash, address, event name, and decoded payload;
- campaign and milestone projections;
- per-contributor contribution and vote projections, including vote attempt;
- per-contributor refund claim events;
- indexer cursor and health/freshness.

Every ETH/wei field is a canonical base-10 decimal string in SQLite and TypeScript JSON; parse to `bigint` for arithmetic. Never use a JavaScript `number`, SQLite floating-point value, or SQL floating type for money.

Event identity includes deployment identity, transaction hash, and log index; the stored block hash supports canonicality checks. Event storage is idempotent, and each block checkpoint commits after its logs. Projection tables are rebuilt atomically by folding retained canonical raw logs. On block-hash mismatch, the scanner finds a common ancestor, rolls back affected events/checkpoints, rescans and rebuilds projections. A shortened chain is handled by treating unavailable block heights as orphaned. `npm run index:reset` clears local raw history and projections, then reconstructs from the configured deployment. `npm run index:verify` compares core projected values and per-wallet contribution totals against escrow reads. A chain reset is detected even if the chain ID is reused, because deployment identity includes chain ID, genesis hash, factory address, and a fresh local deployment run ID. SQLite is a local read projection only and can always be deleted and reconstructed from the chain.

API controls include schema validation, restricted CORS, rate limiting, payload/upload limits, safe error responses, and security headers. Do not expose an arbitrary JSON-RPC proxy. Indexer freshness is exposed so the UI can distinguish cached data from current contract reads.

## Frontend routes and transaction lifecycle

- `/` — overview and recent campaigns.
- `/campaigns` — searchable/filterable campaign list.
- `/campaigns/new` — campaign creation and schedule review.
- `/campaigns/:address` — terms, contribution, milestones, evidence, activity, voting, release, and refund actions.
- `/dashboard` — connected user's contributions, votes, and claimable refunds.
- `/verify` — public file-hash comparison against an evidence commitment, with an explanation that a match proves integrity only.
- `/learn` — beginner guide to escrow and the lifecycle.
- `*` — not-found page.

Wagmi handles React wallet state and Viem handles typed chain reads/transactions. Contract artifacts/deployment information are generated and shared from the contracts workspace. For each transaction the UI shows: review; wallet confirmation; submitted transaction; mined receipt or revert; indexer updated. Also represent disconnected wallet, wrong network, rejection, RPC/API failure, stale index, loading, empty, error, and success states. “Submitted” is never shown as “complete”. Core status is read from the chain or cross-checked against it; API/database data is labeled as a projection.

Layouts support phones and desktop. The landing route now lazy-loads a React Three Fiber scene with a static SVG fallback and reduced-motion support; the scene is decorative and never gates core actions. This library was added after the original foundation phase.

## Trust boundaries and data flow

- **Authority:** factory/escrow bytecode and canonical chain state.
- **Rebuildable/untrusted for fund decisions:** API, SQLite, browser state, cached metadata.
- **Evidence:** a digest and claim/reference, not proof of real-world completion.
- **Local chain:** test accounts and test ETH are valueless; do not use a funded personal wallet.
- **Secrets:** no private key, RPC key, or real credential belongs in source control or frontend variables.

## Repository structure

```text
FundFlow/
├── apps/
│   ├── api/                 # Express routes, auth, evidence, indexer
│   └── web/                 # React/Vite pages and wallet UI
├── contracts/               # Hardhat config, Solidity, tests, scripts
├── packages/
│   ├── shared/              # shared API types and validation schemas
│   └── contract-interface/  # generated ABI and deployment configuration
├── prisma/                  # Prisma schema and migrations
├── tests/
│   └── e2e/                 # Playwright browser tests
├── docs/                    # plan, architecture, security, learning, report, viva
├── presentation/            # final presentation of exactly six slides
├── .env.example             # placeholder values only
├── .gitignore
├── package.json             # npm workspaces and common scripts
├── package-lock.json
└── README.md
```

## Current implementation notes

- The local indexer in `apps/api/src/indexer/scanner.ts` scans the factory and discovered escrow logs one block at a time, records empty-block checkpoints, validates deployment identity and block continuity, rolls back after a reorg, and rebuilds campaign/milestone/contribution/vote/refund projections from canonical raw logs. It exposes reset/rescan and contract-state reconciliation commands plus paginated projection/status/activity APIs. A local rewind E2E test confirms orphan campaign projection removal and replay.
- The existing wallet dashboard reads live contract state but does not show complete vote and transaction history.
- Campaign drafts have canonical JSON hashes, and escrow stores an immutable metadata hash. The publication endpoint verifies factory membership, creator, and metadata hash before associating a draft with an escrow; public detail metadata is only returned as verified after rechecking those values. This flow has a passing browser/API/chain test.
- Evidence upload is authorized against the on-chain creator and its digest can be committed in a separate wallet transaction. The verify page loads the live milestone commitment and only associates stored evidence after both digest and reference match. E2E coverage exercises upload, commit, lookup, matching/mismatching files, weighted approval, and creator withdrawal; truthful real-world progress still requires human judgment.

This diagram and layout describe the approved target architecture. Use `PROJECT_STATUS.md` and the implementation notes above for what is currently implemented and tested; target read APIs and complete event projections remain future work.
