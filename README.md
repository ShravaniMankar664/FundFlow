# FundFlow

**FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum**

FundFlow is an academic local-chain demonstration. Contributors send simulated ETH to a separate escrow contract for a campaign. The contract releases each scheduled amount only after contributors review evidence and vote. A matching evidence hash checks whether a file changed; it does not prove that a real-world claim is true.

The contracts are the authority for money and lifecycle rules. SQLite is intended as a rebuildable display projection; the current scanner stores raw logs and checkpoints, while full projection materialization remains unfinished. FundFlow is incomplete and is not suitable for real funds or public deployment.

## What is implemented now

- Independent campaign escrow and campaign factory contracts.
- Deadline-bound contributions, successful/failed funding finalization, two voting attempts, 50% weighted quorum, sequential milestone claims, timeout halts, and proportional refund math.
- Local Hardhat chain and local-only deployment/ABI export scripts.
- Prisma SQLite schema and initial migration; money fields use decimal strings for wei.
- SIWE-compatible local wallet sessions for the API, with one-time nonces and CSRF checks.
- Responsive React interface, injected local-wallet connection, on-chain campaign listing/creation/detail/contribution, weighted voting, permissionless finalization, creator withdrawals, and halt-refund claims.
- Browser-side SHA-256 file comparison at `/verify`; it does not establish evidence truth or retrieve a campaign commitment automatically.
- Authenticated, CSRF-protected campaign draft API with server-side canonical metadata hashing.
- A local raw event scanner with deployment identity, block checkpoints, idempotent event storage, and rollback after a detected reorganization. Campaign projection materialization and complete replay/reset acceptance tests are unfinished.
- Academic materials: formatted DOCX report, exactly-six-slide PPTX, Markdown slide source, 100 viva questions, 30-topic beginner path, Mermaid diagrams, demo script, and genuine browser screenshots under `presentation/screenshots/`.

The raw indexer still lacks complete materialized projections, and vote/withdrawal/refund history dashboards remain in progress. Campaign creation now signs a metadata draft and verifies the factory escrow/hash before displaying campaign details as verified. The landing page includes a lazy-loaded WebGL scene with an SVG fallback. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for verified progress and gaps.

## Requirements

- Node.js 22.13 or later in the Node 22 line.
- npm 10.
- MetaMask or another injected wallet for the frontend demonstration.

## Install

From the repository directory:

```bash
npm ci
```

The committed lockfile pins the installed dependency tree. `.env.example` contains placeholders only. Copy it to `.env` if you need local configuration; never place a private key, seed phrase, or real credential in source control or browser code.

## Run the local demo

Use separate terminals. The blockchain uses only simulated test accounts and valueless local ETH.

**Terminal 1 — local chain:**

```bash
npm run dev:chain
```

Keep it running at `http://127.0.0.1:8545`, chain ID `31337`. The development node prints publicly known test keys; do not copy them into a wallet used on a real network.

**Terminal 2 — deploy the factory and publish its local ABI/address:**

```bash
npm run deploy:local
```

This command targets only `localhost` and records the factory address, chain ID, deployment block, and genesis hash under `packages/contract-interface/`. If you restart the chain, its state resets; run this command again before using the app.

**Terminal 3 — API:**

```bash
cp .env.example .env
npm run db:generate
npm run db:migrate
npm run dev:api
```

The API listens on `http://127.0.0.1:3001`. Implemented routes include health, wallet authentication, authenticated campaign draft creation/listing/publication verification, public verified campaign metadata reads, and local evidence upload/retrieval. Campaign projection/activity reads are incomplete. Uploads require SIWE session + CSRF, are limited to 5 MiB, and must be allowed image/PDF/plain-text content; campaign ownership is checked from the local escrow.

To scan the configured local deployment into SQLite, run `npm run index:scan` after deployment and database migration. The command checks chain ID/genesis identity, scans raw contract events, checkpoints empty blocks, and rolls back raw history after a detected reorganization. It does not yet materialize all campaign/contribution/milestone tables or provide a complete rebuild command.

**Terminal 4 — website:**

```bash
npm run dev:web
```

Open the local Vite URL printed in the terminal, normally `http://localhost:5173`. In the wallet, select the local Hardhat network (chain ID `31337`). Do not use a funded account or a public network.

## Checks

```bash
npm run compile:contracts
npm run test:contracts
npm test
npm run typecheck
npm run build:web
npm run check:foundation
npm audit
```

The contract tests use Hardhat's Node.js test runner; API tests use Vitest. Run the dependency audit separately and review the unresolved findings documented in `PROJECT_STATUS.md`.

## Architecture and learning

Start with [docs/LEARNING_GUIDE.md](docs/LEARNING_GUIDE.md) and [docs/GLOSSARY.md](docs/GLOSSARY.md), then read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md), and [docs/SECURITY_THREAT_MODEL.md](docs/SECURITY_THREAT_MODEL.md). The key rule is simple: the browser and database can display information, but only the escrow contract can authorize release or refund of its ETH.

## Learning and academic materials

- [30-topic beginner path](docs/LEARNING_PATH_30_TOPICS.md)
- [Project report draft](docs/academic/PROJECT_REPORT.md)
- [Project synopsis](docs/academic/SYNOPSIS.md)
- [Formatted project report](docs/academic/FUNDFLOW_PROJECT_REPORT.docx)
- [100-question viva preparation](docs/academic/VIVA.md)
- [Numbered diagram sources](docs/academic/diagrams/FIGURES.md)
- [Exactly-six-slide content source](presentation/FUNDFLOW_6_SLIDES.md)
- [Exactly-six-slide PowerPoint](presentation/FUNDFLOW_6_SLIDES.pptx)
- [Presentation script and demo checklist](docs/academic/PRESENTATION_SCRIPT.md)
- [Genuine local screenshots](presentation/screenshots/)

Regenerate the Office files after editing their Markdown sources with `npm run generate:academic`. The PPTX contains exactly six slides; the DOCX applies Times New Roman, 12-point body text, numbered heading styles, 1.5 spacing, justification, and page numbers. Replace personal/college placeholders before submission.

The report and slide source retain placeholders for unknown official details. No college/student identity, approval, public deployment, or test result is invented.
