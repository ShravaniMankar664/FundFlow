# FundFlow Technology Stack

## Approved stack

| Area | Choice | Beginner-friendly reason |
|---|---|---|
| Runtime/package manager | Node.js 22 LTS line, npm workspaces | Node is already installed. Workspaces let related app parts share one lockfile and common commands. |
| Smart contracts/local chain | Solidity 0.8.x, Hardhat 3, Hardhat Viem toolbox | Hardhat compiles contracts and starts a local pretend blockchain. Viem is used by its recommended toolbox and the app, so there is one Ethereum client library to learn. |
| Contract libraries | OpenZeppelin Contracts 5.x selectively | Reuse well-reviewed utilities such as reentrancy protection; do not add standards the ETH-only product does not need. |
| Frontend | React, Vite, TypeScript | React builds the pages, Vite runs/builds them, and TypeScript catches many mistakes before runtime. |
| Wallet and chain client | Wagmi, Viem, TanStack Query | Wagmi provides React wallet hooks, Viem provides typed Ethereum reads/writes, and TanStack Query manages loading/cached data. |
| API | Express, TypeScript, Zod, Helmet, CORS, express-rate-limit | Express defines HTTP routes; Zod checks input shape; security headers, restricted cross-origin access, and request limits protect the demo API. |
| Database | Prisma 7, SQLite, `better-sqlite3` adapter | SQLite is a local file and needs no server. Prisma 7 requires an adapter. Wei values are stored as decimal strings, never floating point. |
| Contract/API/UI tests | Hardhat Node test runner, Vitest, React Testing Library, Supertest, fast-check | Cover contract behavior, API routes, React components, HTTP behavior, and generated action sequences. |
| Browser end-to-end | Playwright | Drives the full local app in a browser. Start with Chromium to keep setup manageable. |
| Contract analysis | Slither and npm dependency audit | Static analysis and dependency checks find classes of problems; neither proves safety. |
| 3D graphics | React Three Fiber 9.8.2, Three.js 0.187.0 | A lazy-loaded WebGL escrow/contributor/milestone scene, using React 19-compatible Fiber 9, low-power primitive meshes, reduced-motion support, and an SVG fallback. |

## Compatibility and pinning

The inspected environment has Node `v22.23.2` and npm `10.9.8`. Current upstream documentation lists minimum Node versions met by this runtime: Hardhat 3 requires Node 22.13+, Vite requires 22.12+, and Prisma 7 supports Node 22.12+. Pin exact package versions in workspace manifests and commit `package-lock.json`; regenerate it intentionally rather than allowing unreviewed floating dependency changes.

Prisma 7 requires a driver adapter for direct database connections. FundFlow uses `@prisma/adapter-better-sqlite3`. Regardless of adapter, SQLite storage for wei uses decimal text because wei values can exceed signed 64-bit SQLite integers. JavaScript arithmetic parses these strings to `bigint`.

Cloud storage, hosted blockchain providers, and public deployment packages are not part of this local-first project. The 3D libraries were added after the core product existed and are dynamically loaded on the landing page.

## Planned dependency groups

Exact pins belong in the checked-in manifests/lockfile:

- **Contracts workspace:** `hardhat`, `@nomicfoundation/hardhat-toolbox-viem`, `@openzeppelin/contracts`.
- **Web workspace:** `react`, `react-dom`, `wagmi`, `viem`, `@tanstack/react-query`, `vite`, TypeScript, React types, and `@vitejs/plugin-react`.
- **API workspace:** `express`, `zod`, `helmet`, `cors`, `express-rate-limit`, `prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`, `better-sqlite3`, `dotenv`, and relevant type definitions.
- **Shared package:** `zod` schemas and shared TypeScript interfaces; avoid duplicating types across browser and server.
- **Quality tooling:** Vitest, React Testing Library, Supertest, fast-check, and Playwright are pinned in the relevant workspaces. Chromium is installed in the current development environment for local E2E checks. Slither is a separate Python-based tool and has not yet been run; it is not an npm dependency.

The initial workspace manifests now contain exact, no-caret versions for the chosen JavaScript packages. The source-of-truth list is each workspace `package.json`; `package-lock.json` pins the full transitive dependency tree. Prisma is pinned to `7.10.1` with matching client/adapter versions, Hardhat to `3.25.0`, and Vite to `8.4.4`. These pins were resolved against the current npm registry and the installed Node 22 runtime.

On 18 Dec 2026, `npm audit --omit=dev` reported zero vulnerabilities. The full audit reported 12 high-severity package paths (`GHSA-mrhx-c7xc-m3w5`), all from Zod 3 used by the Hardhat 3 development-tool chain. The production Zod consumer (`abitype`) uses Zod 4.6.7 through a scoped override; `@prisma/config` uses Effect 3.22.1 through a scoped minor-version override; vulnerable `ws` paths use 8.23.3; and the academic presentation generator's `image-size` package uses patched 2.4.0 through a scoped override. `ethers@6.17.0` is test/development tooling and its exact ws pin is overridden to 8.23.3. The remaining Hardhat Zod 3 dependency has no compatible patch within Hardhat 3's declared Zod `^3` range; npm's suggested automatic remediation downgrades Hardhat to major version 2, so that breaking change was not applied. The development finding remains unresolved.

The landing scene uses React Three Fiber `9.8.2`, which pairs with React 19, and Three.js `0.187.0`; see the [official installation compatibility guidance](https://r3f.docs.pmnd.rs/getting-started/installation). It is dynamically imported and does not gate campaign routes.

## Research references

- [Hardhat 3 requirements and setup](https://hardhat.org/docs/getting-started)
- [Hardhat Viem toolbox](https://hardhat.org/docs/plugins/hardhat-toolbox-viem)
- [Vite requirements](https://vite.dev/guide/)
- [Prisma 7 requirements](https://www.prisma.io/docs/orm/v7/reference/system-requirements)
- [Prisma 7 SQLite adapter](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/sqlite)
- [Wagmi React setup](https://wagmi.sh/react/getting-started/)
- [OpenZeppelin Contracts 5 development](https://docs.openzeppelin.com/contracts/5.x/learn/developing-smart-contracts)
- [Solidity security considerations](https://docs.soliditylang.org/en/latest/security-considerations.html)
