# FundFlow Project Status

**Current status (21 December 2026):** locally demonstrable academic prototype with contract, API, wallet and end-to-end browser evidence. The premium frontend transformation is applied across the landing page, explorer, dashboard, detail, wizard, evidence verification and learning routes. The wallet availability error is handled in the UI; six-step campaign creation and publishing pass on a local Hardhat chain. Not production-ready, not independently audited, and not intended for real funds.

**Deployment status:** Vercel build/rewrite scaffold and Render-compatible API port/start support are prepared. No public deploy has happened. Sepolia config, PostgreSQL Prisma support, persistent evidence storage, durable sessions and repeated indexing still block deployment. See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

## Verified implementation

- **Contracts:** campaign factory with isolated escrows; campaign funding, ordered milestones, evidence commitments, contribution-weighted voting, claims and proportional refunds. Local Hardhat contract suite: **9 passed**.
- **API/indexer:** wallet-authenticated off-chain metadata and evidence operations, Prisma/SQLite projections and local event indexing. API suite: **18 passed across seven files**. Root `.env` loading now works from root and workspace entry points. Existing API DB contents were retained.
- **Frontend:** React/Vite app with a cinematic navy landing composition and WebGL escrow/network centerpiece; campaign workspace sidebar and gradient cards; purple split-screen six-step campaign studio; green-accent wallet dashboard; styled detail, verification and learning views. The wallet dialog lists available injected connectors, shows connection/network state, supports local chain switching and disconnect, and explains missing-wallet failures. Campaign wizard validation, step navigation, state retention, review and local publishing are covered. Explorer search/status filters/sorting use live contract data; dashboard figures and progress bars are wallet-derived. Final browser E2E: **16 passed** on chain 31337 with a fresh `/tmp` SQLite database and isolated evidence directory. The route sweep checks console errors and horizontal overflow at eight widths across six routes.
- **Browser/API integration:** frontend uses same-origin `/api` requests through Vite proxy to `127.0.0.1:3001`, preserving the API’s loopback binding and strict session cookies.
- **Academic documents:** report source follows eight chapter titles from the professor’s 43-page reference. DOCX is structurally validated. PDF.js parsed and rendered all **43 PDF pages**; all pages were visually reviewed. All 12 diagram captions and 43 page-number labels are present.
- **Presentation:** exactly six slides; the current deck had already been rendered and visually inspected slide by slide. Slide 5 uses larger genuine application evidence. It was not modified in this final report pass.

## Latest checks

| Command or review | Result |
|---|---|
| `npm run db:validate` | Pass |
| `npm run db:generate` | Pass |
| `npm run db:migrate` | Pass; no pending migration in the preserved API database |
| `npm run typecheck` | Pass |
| `npm run build:web` | Pass; `node:worker_threads` browser externalization warning; lazy FlowScene chunk is about 918 KB uncompressed / 242 KB gzip |
| `npm run build` | Pass; root script typechecks workspaces then builds the Vite frontend |
| `npm run test:contracts` | 9 pass |
| `npm run test --workspace @fundflow/api` | 18 pass / 7 files |
| `DATABASE_URL=file:/tmp/fundflow-final-demo.db npm run test:e2e` | 16 pass after changing the publish fixture deadline to 48 hours to tolerate Hardhat pending-block clock offset; includes create/publish, evidence, reorg, wallet, explorer, wizard, refund and screenshot capture |
| 8-viewport route overflow/console sweep | Pass across `/`, `/campaigns`, `/campaigns/new`, `/dashboard`, `/learn`, `/verify` at 1440, 1280, 1024, 768, 430, 390, 375 and 360 px |
| Local publication/indexing | Factory deployed on chain 31337 at `0xa51c1fc2f0d1a1b8494ed1fe312d7c3a78ed91c0`; E2E confirms the factory transaction and API metadata. Scanner/reorg projection test passed; `index:verify` reconciled the captured demo campaign. |
| DOCX zip/XML check | Pass; 12 diagram SVGs + 12 PNG fallbacks and seven screenshots, page field and expected styles |
| PDF.js | 43 pages parsed/rendered; all pages inspected; expected figure captions and page labels extracted |
| `git diff --check` | Pass |

`npm audit` currently reports 12 high findings under Hardhat's transitive Zod 3.25.76 dependency. A global Zod 4 override violates declared Hardhat dependency ranges; `npm audit fix --force` proposes a breaking Hardhat 2 downgrade. Neither was applied. The browser suite exposed a pending-block-clock fixture issue; the test-only deadline was widened to 48 hours and the full suite passed 16/16.

## Known gaps

- Verified identity/institution details and sign-off text remain placeholders; fill them before submission.
- Current explorer, dashboard and detail screenshots show isolated E2E campaigns on the local test chain; values come from the factory and escrows. These are test records, not real-world campaigns.
- Dashboard has no synthetic charts; historical chart data is not sufficiently available.
- The WebGL hero has a CSS illustration fallback and reduced-motion behavior. It provides animated orbital escrow/network visuals; interactive cursor parallax is not implemented.
- Local injected test-wallet behavior was tested in Playwright. An installed MetaMask extension was not available for an independent extension-backed browser session; public networks and real funds were not used.
- Professional security audit, Slither, fuzz/property tests, comprehensive accessibility and performance reviews were not run in this pass.
- Build warnings remain: `ox/tempo` browser externalization of `node:worker_threads`, ~918 KB FlowScene uncompressed (~242 KB gzip), and the known Three.js Clock deprecation in browser output.
- Production deployment remains blocked by hard-coded local chain/deployment imports, SQLite-only adapter/migrations, filesystem evidence storage, in-memory auth state and no recurring indexer worker. The Vercel scaffold and Render listener/start support do not remove those blockers.

## Academic and demo deliverables

- [Report source](docs/academic/PROJECT_REPORT.md)
- [DOCX](docs/academic/FUNDFLOW_PROJECT_REPORT.docx)
- [PDF](docs/academic/FUNDFLOW_PROJECT_REPORT.pdf)
- [Six-slide presentation](presentation/FUNDFLOW_6_SLIDES.pptx)
- [Professor comparison](PROFESSOR_REFERENCE_COMPARISON.md)
- [Final audit](FINAL_SUBMISSION_AUDIT.md)
- [Deployment guide and target environment variables](DEPLOYMENT_GUIDE.md)
- [Deployment preparation and blockers](DEPLOYMENT_GUIDE.md)
- [100 viva questions](docs/academic/VIVA.md)
- [Presentation script/demo checklist](docs/academic/PRESENTATION_SCRIPT.md)
- Screenshots: `presentation/screenshots/` (11 genuine desktop/mobile route and wallet-state captures, including wizard milestone step; latest capture visually reviewed)

## Local startup

Read `README.md` for the four-terminal sequence. The root `.env` is ignored by Git and points to the existing local SQLite database. Restarting the local chain resets its state and requires `npm run deploy:local`; this is a local development deployment only.

No commit, push, publication, public deployment or financial transaction was performed.
