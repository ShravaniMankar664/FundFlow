# FundFlow Glossary

| Term | Beginner-friendly meaning |
|---|---|
| ABI | A machine-readable description of a contract's functions and events that lets the frontend call it. |
| Address | A public identifier for a wallet or smart contract on an EVM chain. |
| API | A set of web endpoints that lets one program request data or actions from another. |
| Attempt | One creator evidence submission and its associated contributor vote for a milestone. |
| Basis point (BPS) | One hundredth of one percent. 10,000 BPS equals 100%. |
| Blockchain | A shared, append-only record of transactions and contract state maintained by a network. |
| Campaign factory | A contract that creates a separate escrow contract for each campaign. |
| Canonical chain | The currently accepted block history used as the source of truth. |
| Contributor weight | A contributor's recorded ETH contribution, used as their voting weight. |
| CSRF | A browser attack that tries to make an authenticated user submit an unintended request. |
| EIP-4361 / SIWE | A standard message format for proving wallet control by signing a login message. |
| Escrow | Funds held under rules until an allowed release or refund condition occurs. |
| Event | A public log emitted by a smart contract so applications can follow activity. |
| EVM | Ethereum Virtual Machine, the execution environment used by Ethereum-compatible networks. |
| Evidence digest | A fixed-size cryptographic fingerprint of file bytes; it checks integrity, not truth. |
| Factory | A contract that deploys other contracts using a consistent setup. |
| Fuzz/property test | A test that tries many generated inputs or action sequences to check a general rule. |
| Gas | The computational fee for running a transaction on a blockchain. Local test ETH has no real value. |
| Hash | A deterministic fingerprint of data. A changed file normally has a different hash. |
| Idempotent indexing | Processing the same blockchain log twice without recording it twice. |
| Invariant | A rule that must remain true, such as released funds never exceeding the amount raised. |
| Milestone | One ordered portion of the campaign work and its allocation of the funding total. |
| Nonce | A random, single-use value included in a wallet login message to prevent replay. |
| Oracle problem | The difficulty of safely bringing real-world facts, such as completed work, into a blockchain decision. |
| Projection | A database view of blockchain events built for convenient searching; it can be rebuilt. |
| Quorum | The minimum share of eligible voting weight that must participate for a decision to count. |
| Reentrancy | A risk where a receiver calls a contract back during a payment before the original operation finishes. |
| Reorganization (reorg) | A chain change that replaces recent blocks with a different canonical history. |
| Refund denominator | The fixed total-raised amount used to calculate each contributor's proportional refund. |
| Revert | A failed contract transaction; its state changes are rolled back. |
| SQLite | A lightweight database stored as a local file. FundFlow uses it only as a read projection. |
| Transaction | A signed request to change blockchain state, such as contribute, vote, or claim. |
| TypeScript | JavaScript with added type checks that help catch some mistakes before running code. |
| wei | Ethereum's smallest ETH unit; 1 ETH equals 1,000,000,000,000,000,000 wei. |
| Workspace | A set of related npm packages managed together from one repository. |
