# FundFlow Security Threat Model

**Status:** rules approved; local implementation remains in progress. On 18 Dec 2026, the full run passed 9 contract tests, 17 API tests, and 8 browser tests. These tests do not constitute an independent security audit. Production-only npm audit reported zero vulnerabilities; the full audit still reports 12 high-severity development dependency paths through Hardhat 3's Zod 3 dependency (`GHSA-mrhx-c7xc-m3w5`). npm's suggested fix downgrades Hardhat to major version 2, so it was not applied. The project is not suitable for real funds.

## Assets

- ETH held by each campaign escrow on the local chain.
- Correct contribution, creator-claimable, and contributor-refund accounting.
- Fixed milestone schedule, evidence digest/reference, and voting outcome.
- Canonical event history and correctness of the rebuildable SQLite projection.
- Evidence files and wallet/session credentials.

## Actors and trust boundaries

- Campaign creator configures the campaign before funding and submits milestone evidence.
- Contributors send ETH, vote using their recorded contribution weight, and claim eligible refunds.
- Contracts enforce the value rules; browser, API, and database cannot override them.
- RPC/node, API, SQLite, local evidence storage, and browser state may be unavailable, stale, or tampered with.
- The local chain's accounts and ETH are simulated and valueless. Never use a personal funded wallet for routine testing.

## Settled contract controls

- Only ETH is accepted. Creator contributions are rejected.
- Contributions are allowed only while `timestamp < deadline`; funding is finalized at `timestamp >= deadline` by anyone. Goal is a minimum and funding stays open until deadline.
- Schedule is fixed at creation, 1–10 ordered milestones, basis-point shares sum to 10,000, and the final milestone receives integer remainder.
- Immutable evidence digest/reference per attempt for the current milestone, creator-only, before the 30-day submission deadline. Voting lasts 7 days.
- Contribution weights and denominator are frozen at successful funding finalization. Each contributor votes once per attempt. Quorum is at least 50% of eligible contributed ETH; yes must be strictly greater than no.
- A failed first vote allows one retry with a reset tally and new submission window. A failed second vote, missed submission deadline, or missed retry deadline halts the campaign. Approved milestone funds become independently claimable by the creator.
- Full funding-failure refunds; fixed pro-rata remaining-pool refunds after later failure. Formula is floor of fixed refund pool times contributor amount divided by fixed total raised. Rounding dust stays in escrow.
- Creator cancellation is allowed only before first contribution. There is no privileged pause or upgrade path after funding starts; timeouts preserve a path to refunds.
- Pull-based claims, checks-effects-interactions, state updates before ETH transfers, and reentrancy guards. Never iterate through recipients to pay them.

## Main threats and mitigations

| Threat | Impact | Mitigation and verification |
|---|---|---|
| Reentrancy or recipient revert | Duplicate withdrawal or blocked claims | Pull claims; update effects before transfer; guard entry points; test malicious/reverting receivers and independent claims. |
| Incorrect transition or double release | Funds released before approval or twice | Explicit lifecycle and per-milestone status; transitions test at all time boundaries; one release per milestone. |
| Vote manipulation | Duplicate, late, or creator-controlled approval | Creator cannot contribute; fixed contribution weights/denominator; one vote per contributor/milestone; 50% quorum and strict yes > no; test exact thresholds. |
| Refund arithmetic/order bug | Overpayment, unfair claim amount, trapped principal | Fixed pool and denominator, wei integer math, floor calculation; test many claim orders and values; keep dust policy explicit. |
| Campaign setup abuse | Impossible schedule or unbounded work | Validate goal/deadline, 1–10 milestones, exact 10,000 bps total, bounded strings/references, and immutable schedule. |
| Creator disappears | Campaign remains stuck | Evidence deadline and bounded vote window lead to failure and pull refunds. No indefinite pending state. |
| Admin abuse | Pausing/refusing withdrawals | No admin pause, upgrade, or post-contribution cancellation. Factory cannot alter deployed escrow rules. |
| False/malicious evidence | Contributors rely on misleading content | Record digest/reference and uploader; clearly state contract cannot verify truth. Check file bytes and allow-listed type, limit size, and store outside public static paths. |
| Upload abuse/path traversal | Disk exhaustion or arbitrary file access | Wallet-authenticated short-lived upload session, CSRF checks, 5 MiB cap, content-byte checks, random server-generated filenames, rate limits, and API validation. |
| API abuse or data leakage | Resource exhaustion or unintended exposure | Restricted CORS, security headers, rate limits, input schemas, response limits, safe errors, no arbitrary RPC proxy. |
| Duplicate/stale indexed event | UI shows incorrect status | Stable unique event identity; transactionally store event/projection/checkpoint; expose index freshness; cross-check critical chain state. |
| Reorganization/local reset | Projection diverges from chain | Store block and parent hashes; detect canonical mismatch; rollback to common ancestor and replay; include deployment/genesis identity even if chain ID is reused. |
| Wei precision loss | Wrong balances/refunds | Store wei as canonical decimal strings in SQLite/JSON; parse to `bigint`; never convert money to JS `number` or floating-point storage. |
| Wallet/session replay or phishing | Unauthorized upload/session | Nonce, domain, chain, URI, and expiry in signed login; one-time nonce consumption; short-lived session. Signature never substitutes for contract authorization. |
| Secret or dependency leakage | Account compromise or malicious package | Ignore `.env`, use placeholders only, local test accounts, exact versions and lockfile, dependency audit, no secrets in client bundle. |
| 3D performance/accessibility harm | Core actions slow or inaccessible | Lazy-load the WebGL scene on the landing route, cap device pixel ratio, use low-poly primitives, honor reduced motion, and fall back to static SVG if the Canvas fails. Core campaign actions stay outside the canvas. |

## Database/indexer consistency controls

The chain is authoritative; SQLite is a disposable projection. Event uniqueness includes deployment identity, transaction hash, and log index. Event insert, projection update, and checkpoint advance occur in one DB transaction. A block-hash mismatch triggers common-ancestor rollback and replay. A full rebuild must produce the same projections as incremental indexing. All amount columns are text decimals, with validation and exact `bigint` conversion.

## Required verification when implementation exists

- Unit and integration tests for every allowed/forbidden state, deadline boundary, contributor limit, and creator-only action.
- Property/fuzz tests for random funding/voting/claim sequences, refund order permutations, and arithmetic boundaries.
- Invariants: released plus creator claimable never exceeds raised; escrow balance covers outstanding creator/refund liabilities; contributor claim occurs once; milestone release occurs once; no refund exceeds the fixed entitlement.
- Adversarial recipient tests; duplicate vote; no evidence; failed vote; no quorum; partial milestone release followed by refund; rounding dust.
- Indexer replay/duplicate/reorg/reset/wrong-deployment tests; API validation, upload limits, auth, and rate-limit tests.
- Slither and dependency audit with exact tool versions, actual findings, and disposition.

Passing tests and static analysis are evidence, not a proof or a professional audit. The local project is not suitable for custody of real funds. Public deployment requires a separate reviewed plan and explicit approval.
