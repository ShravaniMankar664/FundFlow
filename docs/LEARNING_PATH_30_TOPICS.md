# FundFlow Beginner Learning Path: 30 Topics

Read these topics in order. `LEARNING_GUIDE.md` gives the larger picture; this companion gives a definition, everyday analogy, project example, code fragment/file, and a sentence you can use in a viva. Commands are examples to type in the repository terminal; never type a private key into source files.

## 1. What is programming?

**Simple idea / analogy:** Programming is writing precise instructions, like a recipe. **FundFlow:** `contribute` checks rules, records ETH weight, and emits an event. **File/code:** `contracts/contracts/FundFlowEscrow.sol`, `totalRaised += msg.value;`. This adds the sent wei to the campaign total. **Viva:** “Programming means giving a computer exact steps; FundFlow uses those steps to enforce campaign rules.”

## 2. What is a terminal?

**Simple idea / analogy:** A terminal is a text conversation with the computer, like entering commands at a service desk. **FundFlow:** you start tools from the repository. **File/code:** `README.md`, `npm run dev:web`. npm starts the website development server. **Viva:** “The terminal lets me run project tools and inspect results without clicking through menus.”

## 3. What are Ubuntu and WSL?

**Simple idea / analogy:** Ubuntu is a Linux operating system; WSL runs a Linux environment inside Windows. **FundFlow:** this repository is developed in Ubuntu on WSL2. **File/code:** `README.md`, `pwd` prints the current directory. **Viva:** “WSL lets my Windows computer run Linux development tools used by this project.”

## 4. What is Node.js?

**Simple idea / analogy:** Node.js runs JavaScript programs outside a browser, like a kitchen that can execute a recipe. **FundFlow:** Vite, Express and project scripts run on Node. **File/code:** `apps/api/src/index.ts`, `createApp().listen(...)`. This starts the local API process. **Viva:** “Node.js is the JavaScript runtime used for the FundFlow development tools and backend.”

## 5. What is npm?

**Simple idea / analogy:** npm installs and runs JavaScript packages, like a catalog plus a task runner. **FundFlow:** the npm workspace links the web, API, contracts and shared packages. **File/code:** root `package.json`, `npm run test`. This runs workspace test scripts. **Viva:** “npm manages the pinned dependencies and repeatable commands; `package-lock.json` records resolved versions.”

## 6. What is Git?

**Simple idea / analogy:** Git records snapshots and changes to files, like a project history notebook. **FundFlow:** `git status --short` shows local changes. **File/code:** `.gitignore` excludes `.env`, databases and build output. **Viva:** “Git helps track and review source changes; I should inspect status before committing.”

## 7. What is a blockchain?

**Simple idea / analogy:** A blockchain is an ordered shared record where accepted updates link to prior blocks. **FundFlow:** local blocks contain contract state changes and logs. **File/code:** `apps/api/src/indexer/scanner.ts`, `getBlock({ blockNumber })`. **Viva:** “A blockchain records ordered transactions, but this local one does not prove public decentralization.”

## 8. What is Ethereum?

**Simple idea / analogy:** Ethereum is a programmable blockchain whose EVM runs smart-contract instructions. **FundFlow:** the app uses an Ethereum-compatible local chain. **File/code:** `apps/web/src/wallet/config.ts`, chain ID `31337`. **Viva:** “Ethereum provides the account, transaction and contract execution model; this demo uses a local EVM network.”

## 9. What is ETH?

**Simple idea / analogy:** ETH is the native value unit used for transfers and execution fees on Ethereum. **FundFlow:** contributors send ETH to escrow. **File/code:** `FundFlowEscrow.sol`, `function contribute() external payable`. **Viva:** “FundFlow accepts ETH only; its test ETH on the local chain has no real value.”

## 10. What is a wallet?

**Simple idea / analogy:** A wallet is a key manager that can approve messages and transactions. **FundFlow:** Wagmi asks the injected wallet to connect/sign. **File/code:** `apps/web/src/ui/App.tsx`, `useAccount()`. **Viva:** “The wallet controls an address; connection shows the address, while a signature proves control for API login.”

## 11. What is a transaction?

**Simple idea / analogy:** A transaction is a signed request to change blockchain state, similar to submitting a signed form. **FundFlow:** creating a campaign invokes the factory. **File/code:** `App.tsx`, `writeContract({ functionName: 'createCampaign', ... })`. **Viva:** “The wallet asks me to approve a transaction; the UI waits for a mined receipt before reporting confirmation.”

## 12. What is a smart contract?

**Simple idea / analogy:** A smart contract is a program stored and run by the blockchain. **FundFlow:** escrow contract holds and releases campaign ETH by rules. **File/code:** `FundFlowEscrow.sol`, `claimRefund()`. **Viva:** “The contract makes the money decision on-chain, so the API cannot authorize an otherwise forbidden refund.”

## 13. What is Solidity?

**Simple idea / analogy:** Solidity is a language for writing EVM smart contracts. **FundFlow:** its contracts define campaign state and events. **File/code:** `FundFlowEscrow.sol`, `enum State { Funding, Active, Halted, Completed, Cancelled }`. **Viva:** “Solidity expresses FundFlow's state transitions; the compiler turns it into EVM bytecode.”

## 14. What is escrow?

**Simple idea / analogy:** Escrow is a neutral holding place with agreed release conditions, like money held until a contract condition is met. **FundFlow:** each campaign gets its own escrow address. **File/code:** `CampaignFactory.sol`, `new FundFlowEscrow(...)`. **Viva:** “Each campaign’s ETH is isolated in its own contract and is released only through its fixed rules.”

## 15. What is Hardhat?

**Simple idea / analogy:** Hardhat is a workbench for compiling/testing contracts and running a local chain. **FundFlow:** it executes Solidity tests and local deployment. **File/code:** root `package.json`, `npm run test:contracts`. **Viva:** “Hardhat gives me a repeatable local EVM so I can test with valueless test ETH.”

## 16. What is a factory contract?

**Simple idea / analogy:** A factory is a program that creates other programs, like a workshop making identical products. **FundFlow:** the factory deploys one escrow for each campaign. **File/code:** `CampaignFactory.sol`, `createCampaign(...)`. **Viva:** “The factory provides one creation entry point; the returned campaigns remain separate escrow contracts.”

## 17. What are events?

**Simple idea / analogy:** Events are public receipts emitted by a contract when something happens. **FundFlow:** `ContributionReceived` helps the indexer reconstruct an activity feed. **File/code:** `FundFlowEscrow.sol`, `emit ContributionReceived(...)`. **Viva:** “Events help search and history; financial authorization still reads contract state.”

## 18. What is React?

**Simple idea / analogy:** React builds a page from reusable pieces, like assembling a screen from blocks. **FundFlow:** wallet, campaign and wizard sections are components. **File/code:** `apps/web/src/ui/App.tsx`, `function Wallet() { ... }`. **Viva:** “React updates the visible interface when state such as the connected wallet changes.”

## 19. What is TypeScript?

**Simple idea / analogy:** TypeScript adds labels and checks to JavaScript values, like labeling boxes before storing things. **FundFlow:** it checks API and wallet data shapes before runtime. **File/code:** `apps/api/src/indexer/store.ts`, `type IndexedEvent = { ... }`. **Viva:** “TypeScript catches many shape mistakes during development, but it does not prove the application is correct.”

## 20. What is Vite?

**Simple idea / analogy:** Vite serves the development website quickly and packages it for release. **FundFlow:** it runs the React app locally and builds static assets. **File/code:** `apps/web/package.json`, `vite` and `vite build`. **Viva:** “Vite is the frontend development server and production bundler.”

## 21. What is an API?

**Simple idea / analogy:** An API is a defined way for programs to request information or an action, like a menu at a counter. **FundFlow:** the browser requests a nonce or uploads an evidence file. **File/code:** `apps/api/src/app.ts`, route `/api/health`. **Viva:** “The API supports off-chain tasks; it does not move escrow ETH.”

## 22. What is Express?

**Simple idea / analogy:** Express is a Node library for defining web request routes and middleware. **FundFlow:** it applies security middleware and mounts API routes. **File/code:** `apps/api/src/app.ts`, `app.use('/api/drafts', draftRoutes)`. **Viva:** “Express receives HTTP requests and routes them to validated application handlers.”

## 23. What is SQLite?

**Simple idea / analogy:** SQLite is a database stored in a local file rather than a separate database server. **FundFlow:** it keeps drafts, evidence metadata and indexer records. **File/code:** `prisma/schema.prisma`, `CampaignDraft`. **Viva:** “SQLite is convenient for a local prototype; the chain remains financial truth and the DB can be rebuilt.”

## 24. What is Prisma?

**Simple idea / analogy:** Prisma maps typed application objects to database tables, like a labeled organizer. **FundFlow:** Prisma defines and accesses the SQLite schema. **File/code:** `apps/api/src/db.ts`, `new PrismaClient({ adapter })`. **Viva:** “Prisma provides a typed database client and schema migrations for FundFlow.”

## 25. What is Wagmi?

**Simple idea / analogy:** Wagmi supplies React hooks for wallet account and blockchain state. **FundFlow:** it connects the injected wallet and tracks a transaction. **File/code:** `App.tsx`, `useAccount()` / `useWriteContract()`. **Viva:** “Wagmi links React UI state to wallet and chain operations.”

## 26. What is Viem?

**Simple idea / analogy:** Viem is a typed Ethereum client that encodes contract calls and reads RPC data. **FundFlow:** it formats ETH and checks campaign contract state. **File/code:** `App.tsx`, `parseEther(value)`. **Viva:** “Viem handles Ethereum data types and calls; `bigint` avoids floating-point wei errors.”

## 27. How does the frontend connect to contracts?

**Simple idea / analogy:** The page asks the wallet to sign, then waits for the chain's receipt. **FundFlow:** click → wallet confirmation → transaction hash → mined receipt → refreshed reads. **File/code:** `App.tsx`, `useWaitForTransactionReceipt({ hash })`. **Viva:** “The browser reads with RPC and requests user-approved writes through the connected wallet.”

## 28. How does the backend work?

**Simple idea / analogy:** The backend is a service that checks and stores non-financial app data. **FundFlow:** nonce/signature/session protects draft and evidence routes. **File/code:** `apps/api/src/auth.ts`, `requireSession` and `requireCsrf`. **Viva:** “The API verifies identity and validates uploads, but the escrow independently checks contract permissions.”

## 29. How does event indexing work?

**Simple idea / analogy:** An indexer reads block receipts into tables so the site can search history. **FundFlow:** scanner stores raw logs and block hashes, rebuilds campaign/activity projections, and rolls back after a reorg. **File/code:** `apps/api/src/indexer/scanner.ts`, `scanDeployment()`. **Viva:** “The scanner rebuilds display projections from canonical logs; SQLite is a local read model and the escrow remains authoritative.”

## 30. How is evidence hashed and verified?

**Simple idea / analogy:** A hash is a file fingerprint; changing bytes changes the fingerprint. **FundFlow:** API computes SHA-256 and a browser compares bytes with a supplied digest. **File/code:** `apps/api/src/routes/evidence.ts`, `createEvidenceHash(bytes)`. **Viva:** “A match verifies byte integrity only; neither a hash nor blockchain proves the real-world claim is true.”

## Trace a transaction yourself

1. Open `apps/web/src/ui/App.tsx` and find the `createCampaign` call.
2. Follow the factory ABI in `packages/contract-interface/src/generated/abis.ts`.
3. Read `CampaignFactory.sol` and find `createCampaign` and `CampaignCreated`.
4. Open the deployed escrow behavior in `FundFlowEscrow.sol`.
5. Find the matching test in `contracts/test/FundFlowEscrow.test.ts`.
6. Explain in your own words: which wallet signed, which contract ran, what state changed, what event was emitted, and when the interface showed success.

## Project file map

| Path | Purpose |
|---|---|
| `contracts/contracts/` | Solidity factory, escrow, and adversarial test receiver. |
| `contracts/test/` | Contract lifecycle and accounting tests. |
| `contracts/scripts/` | Local deployment and ABI export. |
| `apps/web/src/ui/` | React routes, UI behavior and styling. |
| `apps/web/src/wallet/` | Local EVM chain and Wagmi wallet setup. |
| `apps/api/src/auth.ts` | Wallet nonce/signature session and CSRF logic. |
| `apps/api/src/routes/` | Draft and evidence HTTP routes. |
| `apps/api/src/indexer/` | Idempotent raw log storage and local scanner. |
| `prisma/schema.prisma` | Database table definitions and indexes. |
| `packages/shared/` | Shared canonical metadata serialization. |
| `packages/contract-interface/` | Generated ABIs and local deployment identity. |
| `tests/e2e/` | Playwright browser tests and screenshot capture. |
| `docs/` | Architecture, implementation, security and beginner materials. |
| `docs/academic/` | Report, diagrams, viva and presentation script. |
| `presentation/` | Six-slide source and genuine local browser screenshots. |
