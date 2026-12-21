# FundFlow deployment guide

## Current status

The Vercel static build configuration is prepared, and the API now has a Render-compatible `start` command and production port binding. **FundFlow is not ready to deploy yet.** Do not create a public deployment from the current code: frontend/API chain configuration is still pinned to the local Hardhat deployment, Prisma and file storage are SQLite/local-filesystem based, and API authentication state is in memory. The sample environment files in `deploy/` describe the target names and are not consumed by the application yet.

This project must remain on Sepolia (chain ID `11155111`) for the public demonstration. Sepolia uses test ETH. Never configure chain ID `1` or a Mainnet RPC. The frontend build configuration does not itself make the blockchain integration Sepolia-ready.

## What has been prepared

- Root `vercel.json`: Vite production build, output directory `apps/web/dist`, and SPA deep-link rewrite.
- API `start` script and listener: reads Render `PORT` and binds `0.0.0.0` only in production; local mode keeps its loopback bind.
- Root `npm run build`: runs workspace type checks and the Vite production build.
- `deploy/.env.vercel.example` and `deploy/.env.render.example`: placeholders only; no credentials or service URLs are included.

## Required engineering work before deployment

1. Add a runtime chain/deployment config consumed by the UI, metadata API, evidence routes and indexer. Keep local chain `31337` as the default for local development and use Sepolia only when the production environment explicitly selects it. Configure Wagmi and all contract reads/writes from that same chain configuration.
2. Add a Sepolia deployment script/configuration that writes the verified chain ID, factory address, deployment block, genesis identity and deployment run ID. No Sepolia deployment has been sent. Keep any deployer key in a one-time secret store, never in this repository.
3. Keep the local SQLite adapter working while adding a PostgreSQL Prisma schema/client, PostgreSQL adapter and separate PostgreSQL migrations. Current migrations are SQLite-specific and must not be run against PostgreSQL. No existing local-chain rows should be copied into the Sepolia projection.
4. Replace filesystem evidence storage with private persistent object storage while retaining content-type checks, size limits, owner checks and SHA-256 verification.
5. Persist nonce/session state across API restarts and instances. The current `SESSION_SECRET` example is unused. Configure exact CORS origins and use same-site custom domains (for example `app.<your-domain>` and `api.<your-domain>`) with the current `SameSite=Strict` cookie; Vercel and Render default domains are cross-site for this flow.
6. Add a Render worker/scheduled service to run the indexer repeatedly. `npm run index:scan` is currently a one-shot process. Confirm locking/idempotency when API and worker share the production database.
7. Add production-mode tests for configuration validation, Sepolia contract reads, metadata publication, evidence storage, API cookies, migration and indexer operation. The deployment must reject Mainnet and refuse placeholder factory addresses.

## Target environment variables

Templates are in `deploy/`. Values are intentionally not invented.

### Vercel

- `VITE_API_BASE_URL`: public Render API origin.
- `VITE_CHAIN_ID`: `11155111` for Sepolia.
- `VITE_CHAIN_RPC_URL`: browser-visible Sepolia RPC URL. Any key in a `VITE_` value is public; use an endpoint/key intended for exposure or a public RPC.
- `VITE_FACTORY_ADDRESS`: verified Sepolia factory address after deployment.
- `VITE_DEPLOYMENT_BLOCK`: verified factory deployment block.

Current frontend code does **not** yet read these variables; they are a target contract for the required configuration change.

### Render API

- `NODE_ENV=production`
- `PORT`: supplied by Render; code now reads it.
- `WEB_ORIGIN`: exact Vercel custom frontend origin, with scheme and no path.
- `CHAIN_ID=11155111`
- `CHAIN_RPC_URL`: server-side Sepolia RPC. Keep provider credentials in Render secrets.
- `FACTORY_ADDRESS`, `DEPLOYMENT_BLOCK`, `GENESIS_BLOCK_HASH`, `DEPLOYMENT_RUN_ID`: values from a verified Sepolia deployment.
- `DATABASE_URL`: managed PostgreSQL connection string after the PostgreSQL adapter/schema work is complete.
- `SESSION_SECRET`: intended secret for the persistent session implementation; current auth code does not consume it.
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: intended private object-storage settings; current evidence routes do not consume them.

Never put deployer keys, `SESSION_SECRET`, database passwords, RPC credentials or storage credentials in Vercel `VITE_*` variables or committed files.

## Deployment steps after the blockers are fixed

1. **Sepolia deployment (requires explicit approval first):** review the exact factory deployment transaction and test-ETH requirement. Use a separate wallet containing only Sepolia test ETH. Deploy only after approval, then verify chain ID, bytecode, factory address, deployment block and source. Record the deployment metadata. Do not use Mainnet.
2. **PostgreSQL:** create an isolated managed PostgreSQL database. Configure a PostgreSQL Prisma schema/client and apply the PostgreSQL migration using `prisma migrate deploy`. Do not point this command at the existing SQLite database.
3. **Evidence storage:** create a private object bucket and enter its keys only into the Render secret store. Test upload, download, hash mismatch and deleted/missing-file handling.
4. **Render API:** connect the existing Git repository without changing its remote. Use repository root `/`, Node 22, install command `npm ci`, build command `npm run build`, start command `npm run start --workspace @fundflow/api`, and health path `/api/health`. These commands become deployable only after the production database/chain/storage blockers above are implemented and tested. Set `WEB_ORIGIN` to the final exact frontend origin.
5. **Render indexer:** add a separate worker or scheduled job using the same database and Sepolia configuration. Run one initial scan, verify replay/reconciliation, then confirm it continues keeping projections current.
6. **Vercel:** import the existing GitHub repository (a Git remote is not currently configured in this checkout). Use repository root `/`; `vercel.json` sets `npm run build` and `apps/web/dist`. Set the Vercel variables above only after frontend code consumes them and the Sepolia deployment is verified.
7. **Final smoke tests:** verify `/api/health`, strict CORS, wallet sign-in and cookie behavior, Sepolia chain ID/address, factory campaign listing, create/publish, contribution using Sepolia test ETH, evidence upload/verification, voting and release/refund paths. Capture the public URLs and transaction hashes only after they are actually observed.

## Free-tier and persistence note

Render currently documents free web services and free PostgreSQL, but its free PostgreSQL databases expire 30 days after creation and free web services have limitations. That is suitable only for a short-lived preview, not a dependable long-term university demo. Do not select an option that requires a payment method or paid plan without approval. See [Render free services and database limits](https://render.com/docs/free).

## Local development remains separate

Continue using `.env.example`, SQLite, chain `31337`, the existing Hardhat scripts and the Vite proxy for local work. Do not overwrite the ignored local `.env` or SQLite files while preparing production settings. The production templates are not local `.env` files.

## Public deployment state

No public frontend, API, database or Sepolia deployment is currently verified. The URL `http://localhost:5174` is local only. No deployment transaction, public publish, paid service, or real-money transaction has been performed.
