# FundFlow Project Status

**Current stage: local implementation and academic package in progress.** Core local lifecycle and UI flows are implemented. A raw event scanner, checkpoint and reorg rollback foundation, on-chain campaign metadata publication/verification, formatted six-slide PPTX, formatted DOCX report, expanded viva/diagrams, genuine screenshots, and a lazy-loaded React Three Fiber WebGL scene were added and exercised. The application is not complete to the full request: projection materialization, a full evidence-to-chain integration test, and clean reorg/reset replay acceptance tests remain incomplete. No public chain or real funds are involved.

## Implementation progress (2026-12-17)

| Area | Implemented | Tested / verified | Remaining |
|---|---|---|---|
| Contracts | Independent escrow and factory; immutable metadata hash and milestone schedule; ETH funding, pre-contribution cancellation, two evidence attempts, contribution-weighted voting, 50% quorum, sequential releases, permissionless timeout/finalization, failed-funding and fixed-denominator proportional refunds; full-precision allocation/refund math | 18 Dec 2026: `npm run compile:contracts` completed; Hardhat reported no contracts to recompile. `npm run test:contracts`: 9 passing, covering schedule, creator restriction, deadline, failed refund, quorum/no-quorum, duplicate vote, reentrant refund callback, retry, timeout, sequential release, refund pool and rounding dust | Broader boundary/property/fuzz/invariant tests remain outstanding; no independent security audit |
| Local deployment | Local Hardhat chain script, localhost-only factory deployment, ABI export from build artifacts; deployment record includes chain ID, genesis identity, factory, deployment block and reset run ID | Factory deployed successfully to local chain 31337 and used by a real browser transaction signed by a local unlocked test account | Local state resets when the chain restarts; rerun `npm run deploy:local` before using the app |
| Database | Prisma schema for deployment identity, blocks, raw logs, campaign/milestone/contribution/vote projections, drafts and off-chain evidence metadata; wei columns use decimal strings; migrations include local `runId` | Prisma generation and migration rerun passed. Store tests cover exact bigint serialization, duplicate suppression, cursor commit after block completion, reorg conflict detection, rollback, and deployment identity. `scanDeployment()` ran on the local chain and indexed through block 4 (3 raw events; 3 factory campaigns discovered). | Full campaign/milestone/contribution/vote projection materializer, rebuild command, simulated reorg/reset acceptance test, and indexed state cross-check against escrow state remain incomplete. |
| API | Express security middleware/health; SIWE-compatible nonce/signature/domain/URI/address/chain/expiry checks; HTTP-only SameSite session, CSRF; authenticated, CSRF-protected campaign drafts with server-side canonical hash; factory/creator/metadata-hash verification before publication and on public metadata reads; local evidence upload/read with byte-signature allow-list, 5 MiB cap, random filenames, SHA-256 integrity check, and on-chain creator authorization; idempotent raw event scanner with deployment identity, checkpoints, parent/block-hash checks, and rollback | 18 Dec 2026: API typecheck passed; 17 API unit tests passed across 6 files, including event-store cursor/reorg cases. Browser E2E created a draft, signed in, created a factory campaign, published metadata, and loaded the public verified detail view. Local scanner indexed through block 4, 3 raw events, 3 campaigns discovered. | Sessions/nonces are in-memory; no complete event projection materializer, campaign activity API, indexed state cross-check, or full evidence upload-to-commit-to-file-verification browser flow. |
| Frontend | Responsive React shell; Wagmi injected wallet/local network; chain-backed explorer; six-step creation wizard with signed metadata draft/publication; detail route displays metadata only after factory/creator/hash verification; on-chain contribution, evidence upload + commitment, weighted vote, permissionless finalization, creator withdrawal, contributor refund and pre-funding cancellation; client-side evidence hash verification; lazy-loaded React Three Fiber scene with low-power primitives, animated funding tokens, reduced-motion support, and static SVG fallback | 18 Dec 2026: full workspace typecheck and web production build passed. The 8-test Playwright suite passed; campaign E2E exercised signed metadata publication and public verified-detail reads, and screenshot capture verified the WebGL canvas. Vite warns that `ox/tempo` externalizes `node:worker_threads`; the lazy scene chunk is 242 KB gzip and Vite reports its uncompressed size above the default chunk warning threshold. | Verify page still requires manually entered file commitment and does not identify milestone; upload/sign-in/on-chain evidence submission lacks a complete end-to-end test; voting/withdrawal/refund E2E coverage and full activity history remain incomplete. |
| Academic materials | Project synopsis; structured Markdown report source and formatted DOCX; exactly-six-slide PPTX and Markdown source; numbered Mermaid diagram sources; presentation script/demo checklist; 100 viva Q&As; 30-topic beginner path; genuine local screenshots | 18 Dec 2026: screenshot capture is included in the passing 8-test Playwright run. `docs/academic/VIVA.md` contains 100 questions; diagram source contains Figures 1.1–1.11; deck package contains exactly 6 slide XML parts. Report and source materials are present. | Unknown college/student details remain placeholders. Mermaid diagrams are provided as source and should be rendered/checked by the student before submission. |

## Environment inspection

| Item | Observed state |
|---|---|
| Working directory | `/home/shravani/code/FundFlow` |
| Operating system | Ubuntu 24.04.4 LTS on x86_64 WSL2 (Microsoft kernel) |
| Node.js / npm | Node.js `v22.23.2`; npm `10.9.8` |
| Git | Git `2.43.0`; branch `master`; repository started without commits and now has a local milestone commit. |
| Solidity/Ethereum tools before setup | `solc`, `forge`, `cast`, `anvil`, and `hardhat` were not on PATH |
| VS Code | Windows VS Code command was found through PATH, but WSL CLI returned a socket error; WSL integration remains unconfirmed |
| Utilities | Python 3, curl, wget, make, and gcc available; Docker/Podman, sqlite3 CLI, psql, jq, and pip3 not found |
| Browser/testing tools before setup | Assistant web research available; no local browser automation tool or project test runner installed |
| Codex subagents | Collaboration tools available; contract, backend and frontend specialists were delegated isolated tasks and their changes were integrated/reviewed |

## Approved architecture

- Solidity ETH-only crowdfunding, a campaign factory, and independent escrow per campaign.
- Approved immutable funding, milestone, evidence, voting, release, refund, rounding, cancellation, and emergency rules are in `docs/IMPLEMENTATION_PLAN.md` and `docs/ARCHITECTURE.md`.
- Contracts are the source of truth. Prisma/SQLite is a rebuildable event projection; all wei values in the database are decimal strings, never floating-point values.
- React/Vite/Wagmi/Viem frontend, Express API, reorg-aware event indexer, local evidence storage, and exactly six presentation slides are planned.
- No DAO, token, NFT, unrelated feature, public deployment, or real-money use.

## Foundation files and dependency status

The six planning documents and npm workspace foundation are present. External workspace dependencies are exact-pinned in each `package.json` and `package-lock.json` records the resolved tree. `npm ci` completed successfully. `npm run check:foundation` passed after the local workspace links were reconciled. JSON parsing checks passed for every workspace manifest and the lockfile. `better-sqlite3` loaded and executed an in-memory `select 1` query successfully.

The local Hardhat node started successfully outside the sandbox. An `eth_chainId` RPC request returned `0x7a69` (31337). Starting the node inside the sandbox failed because binding to `127.0.0.1:8545` was denied; local RPC verification therefore used the approved outside-sandbox command path.

The 18 Dec 2026 full audit reports **12 high-severity development-tool dependency paths** and **0 production vulnerabilities** (`npm audit --omit=dev`). The advisory is `GHSA-mrhx-c7xc-m3w5` for affected Zod versions below 4.6.6; paths enter through Hardhat 3's Zod 3 dependency. Scoped compatibility overrides keep production `abitype` on Zod 4.6.7, Prisma config on Effect 3.22.1, vulnerable `ws` instances on 8.23.3, and the presentation generator's `image-size` on patched 2.4.0. npm's suggested full fix downgrades Hardhat to major version 2, which was not applied because it would break the approved Hardhat 3 foundation. The Hardhat dev dependency finding remains unresolved.

The local Hardhat chain and factory were running for final E2E and scanner verification. The local SQLite scan recorded raw contract events and checkpoints. Metadata drafts are now published only after matching the on-chain factory, creator, and metadata hash. Evidence storage and on-chain commitment are implemented in separate UI/API actions, but the full upload-to-commit-to-verification browser flow remains untested. Do not present the raw scanner as a complete materialized indexer.

## Current verified checks (2026-12-18)

- `npm run compile:contracts`: passed; no contracts required recompilation.
- Final rerun: `npm test` passed (API 17, contracts 9, Playwright 8; 34 total); `npm run typecheck` passed; `npm run build:web` passed. Build reports the known `node:worker_threads` externalization warning and large lazy 3D chunk.
- `npm run typecheck`: passed.
- `npm run build:web`: passed with the documented `node:worker_threads` externalization warning.
- `npm audit --omit=dev`: previously reported 0 vulnerabilities. Final rerun could not contact `registry.npmjs.org` (`EAI_AGAIN`), so the audit result was not refreshed this run.
- Scanner: indexed to block 4; 3 raw events; 3 campaigns found on this temporary local chain.
- Genuine screenshots: seven route captures under `presentation/screenshots/`.
- Full development dependency audit, Slither, complete reorg/reset replay, and professional audit: not verified.

## Security and credentials

No credential values were inspected or added. `.env.example` contains placeholders only; `.env` is ignored. The local chain uses simulated accounts with valueless ETH. Never reuse its printed test keys with real funds.
