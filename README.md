# FundFlow

**FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum**

FundFlow is an academic crowdfunding demonstration. Contributors send test ETH to a separate escrow contract for a campaign. The contract releases each scheduled amount only after contributors review evidence and vote. A matching evidence hash checks whether a file changed; it does not prove that a real-world claim is true. The current checked-in runtime is local-only; Sepolia/Vercel/Render production blockers are listed in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

The contracts are the authority for money and lifecycle rules. SQLite is a rebuildable display projection. FundFlow has not received a professional audit and is not suitable for real funds. No public deployment has been verified.

## What is implemented now

- Independent campaign escrow and campaign factory contracts.
- Deadline-bound contributions, successful/failed funding finalization, two voting attempts, 50% weighted quorum, sequential milestone claims, timeout halts, and proportional refund math.
- Local Hardhat chain and local-only deployment/ABI export scripts.
- Prisma SQLite schema and initial migration; money fields use decimal strings for wei.
- SIWE-compatible local wallet sessions for the API, with one-time nonces and CSRF checks.
- Responsive React interface, injected local-wallet connection, on-chain campaign listing/creation/detail/contribution, weighted voting, permissionless finalization, creator withdrawals, and halt-refund claims.
- SHA-256 evidence upload, on-chain commitment, campaign/milestone lookup, and browser-side file comparison at `/verify`; it checks byte integrity, not evidence truth.
- Authenticated, CSRF-protected campaign draft API with server-side canonical metadata hashing.
- A reorg-aware scanner that records canonical raw events/checkpoints and rebuilds campaign, milestone, contribution, vote, and refund projections. It exposes paginated campaign/activity reads, reset/replay, and escrow-state reconciliation.
- Campaign explorer search across verified metadata and addresses, filters for actual escrow states, and sorting by factory order, raised ETH, or funding progress. Financial values are read directly from escrow contracts.
- Connected-wallet dashboard summaries for campaigns created, campaigns supported, and the wallet's recorded contributions. Historical campaign activity remains in the indexed campaign detail view; no synthetic analytics are shown.
- Academic materials: formatted DOCX report, exactly-six-slide PPTX, Markdown slide source, 100 viva questions, 30-topic beginner path, Mermaid diagrams, demo script, and genuine browser screenshots under `presentation/screenshots/`.

Campaign creation signs a metadata draft and verifies the factory escrow/hash before displaying campaign details as verified. Its six-step wizard reports validation errors, retains entered values, and presents the full terms before wallet confirmation. The wallet dialog lists only browser connectors Wagmi can resolve, shows account/network state, handles wrong-chain recovery, and explains missing-wallet failures. The landing page includes a lazy-loaded WebGL escrow illustration with an SVG fallback. Dashboard summaries and progress bars use live contract values; a time-series chart is not shown because the available local history is not a trustworthy analytics sample. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for current verification and limitations.

## Technology stack

| Area | Technologies |
|---|---|
| Smart contracts | Solidity, Hardhat 3, OpenZeppelin |
| Frontend | React 19, TypeScript, Vite, Wagmi 3, Viem, Three.js / React Three Fiber |
| API | Node.js, Express 5, TypeScript, SIWE-style wallet signature verification |
| Database and indexing | Prisma 7, SQLite for local development, Viem event scanner and rebuildable projections |
| Browser and contract tests | Playwright, Vitest, Hardhat Node.js test runner |
| Academic deliverables | DOCX, PDF, six-slide PPTX, diagrams, viva and demo script |

## Architecture

```text
Browser wallet ──signs transactions──> CampaignFactory ──creates──> Campaign escrow
     │                                      │                          │
     ├── React/Vite + Wagmi/Viem ──reads────┴──────────────────────────┘
     │
     └── SIWE + CSRF ──> Express API ──> Prisma/SQLite (local projection and metadata)
                                   ├── evidence file storage (local development)
                                   └── event scanner/replay <── canonical chain logs
```

The escrow contracts are authoritative for campaign funds and lifecycle rules. The API database is a rebuildable display/index projection. Evidence files are off-chain; the contract stores a hash/reference, and a matching hash establishes byte integrity only. Current code and deployment settings are local-development oriented; see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) before attempting a public deployment.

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
cp -n .env.example .env
npm run db:generate
npm run db:migrate
npm run dev:api
```

The API listens on `http://127.0.0.1:3001`. It provides health and indexer status, wallet authentication, protected campaign drafts, verified metadata, paginated campaign/activity projections, and evidence upload/retrieval. Uploads require SIWE session + CSRF, are limited to 5 MiB, and must be allowed image/PDF/plain-text content; campaign ownership is checked from the local escrow.

To scan the configured local deployment into SQLite, run `npm run index:scan` after deployment and database migration. The scanner checks chain/deployment identity, checkpoints empty blocks, rolls back orphaned history, and rebuilds all display projections from canonical logs. `npm run index:verify` reconciles projected creator, goal, raised amount, state, milestone cursor, and contributor totals against escrow state. `npm run index:reset` clears local index data and rescans the current chain; it does not reset blockchain state. API amounts remain exact decimal wei strings.

**Terminal 4 — website:**

```bash
npm run dev:web
```

Open the local Vite URL printed in the terminal, normally `http://localhost:5173`. In the wallet, select the local Hardhat network (chain ID `31337`). Do not use a funded account or a public network.

### Demo walkthrough

1. Open Explore and inspect a campaign's live contract state.
2. Connect the injected wallet to FundFlow Local (31337).
3. Create a campaign, complete all six wizard steps, and confirm the local test transaction.
4. Open the campaign details and inspect its funding goal, milestones and activity.
5. As a creator, upload milestone evidence, submit its on-chain hash, then test verification and contributor voting with local test accounts.
6. To demonstrate a failed campaign refund, use the isolated Playwright refund flow; do not use real funds or public networks.

## Checks

```bash
npm run compile:contracts
npm run test:contracts
npm test
npm run typecheck
npm run build:web
npm run build
npm run test:contracts
npm run test --workspace @fundflow/api
npm run test:e2e
npm run check:foundation
npm audit
npm run index:verify
```

The contract tests use Hardhat's Node.js test runner; API tests use Vitest. Run the dependency audit separately and review the unresolved findings documented in `PROJECT_STATUS.md`.

## Deployment preparation

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for the Vercel/Render/Sepolia architecture, target environment variables and verified blockers. The Vercel build/rewrite scaffold is present, but the app is not production-ready until chain selection, PostgreSQL, durable evidence storage, persistent sessions and a running indexer are implemented and tested. Never enter a production secret into a `VITE_*` variable.

## Architecture and learning

Start with [docs/LEARNING_GUIDE.md](docs/LEARNING_GUIDE.md) and [docs/GLOSSARY.md](docs/GLOSSARY.md), then read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md), and [docs/SECURITY_THREAT_MODEL.md](docs/SECURITY_THREAT_MODEL.md). The key rule is simple: the browser and database can display information, but only the escrow contract can authorize release or refund of its ETH.

## Academic artifact regeneration

`npm run generate:academic` renders the numbered diagrams and regenerates the editable DOCX. To explicitly regenerate the six-slide PPTX, run `node scripts/generate-academic.mjs --generate-slides --slides-output /tmp/FUNDFLOW_6_SLIDES.candidate.pptx` and validate the candidate before replacing the current deck. `npm run generate:report-pdf` creates the paginated PDF with Chromium. Student/college placeholders are intentionally retained until verified details are supplied.

## Learning and academic materials

- [30-topic beginner path](docs/LEARNING_PATH_30_TOPICS.md)
- [Project report draft](docs/academic/PROJECT_REPORT.md)
- [Professor-reference comparison (all 43 pages inspected)](PROFESSOR_REFERENCE_COMPARISON.md)
- [Project synopsis](docs/academic/SYNOPSIS.md)
- [Editable project report](docs/academic/FUNDFLOW_PROJECT_REPORT.docx)
- [PDF project report](docs/academic/FUNDFLOW_PROJECT_REPORT.pdf)
- [100-question viva preparation](docs/academic/VIVA.md)
- [Numbered diagram sources](docs/academic/diagrams/FIGURES.md) and [rendered SVG/PNG figures](docs/academic/diagrams/rendered/)
- [Exactly-six-slide content source](presentation/FUNDFLOW_6_SLIDES.md)
- [Exactly-six-slide PowerPoint](presentation/FUNDFLOW_6_SLIDES.pptx)
- [Presentation script and demo checklist](docs/academic/PRESENTATION_SCRIPT.md)
- [Genuine local screenshots](presentation/screenshots/) — current landing, explorer, wizard, connected wallet, dashboard, campaign detail, evidence verification, wallet dialog, learning and mobile views.

Regenerate the Office files after editing their Markdown sources with `npm run generate:academic`. The PPTX contains exactly six slides; the DOCX applies Times New Roman, 12-point body text, numbered heading styles, 1.5 spacing, justification, and page numbers. Replace personal/college placeholders before submission.

The report and slide source retain placeholders for unknown official details. No college/student identity, approval, public deployment, or test result is invented.
