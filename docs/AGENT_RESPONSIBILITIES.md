# FundFlow Agent Responsibilities

## Session capability and student ownership

Codex collaboration/subagent tools are available and have been authorized for the implementation phase. Specialists own separate contract, backend/database, and frontend areas; the chief architect integrates interfaces, reviews financial rules, runs full checks, and maintains status. The student is the individual project owner and must be able to explain all accepted work, especially the escrow rules and test results.

## Proposed work lanes

| Role | Responsibility | Boundary and handoff |
|---|---|---|
| Chief architect/lead | Keep approved rules, interfaces, schedule, and status consistent; review changes. | Never mark planned or delegated work as complete without evidence and review. |
| Contract implementer | Factory, isolated escrow lifecycle, events, local deployment, unit/integration/property tests. | Must follow the approved economic rules exactly; no public deployment, upgrade path, or real funds. |
| Backend/indexer implementer | Prisma/SQLite projection, wei-as-decimal-string handling, Express read API, evidence upload, auth, reorg/reset/replay. | Chain is authoritative; DB is rebuildable; API cannot authorize or move escrow funds. |
| Frontend implementer | Approved routes, Wagmi/Viem transactions, transaction states, responsive and accessible UI. | Use generated contract interface; show index staleness; keep the existing lazy WebGL scene decorative, low-power, reduced-motion aware, and backed by static SVG. |
| Verification/security reviewer | Review contract accounting and access rules, event replay, API boundaries, dependency risk, and threat model. | Separate reviewer from author where possible; report commands/results; not a formal audit. |
| Academic materials author/reviewer | Complete report, numbered figures/tables/diagrams, learning guide, exactly six slides, individual viva preparation. | Use only verified behavior and actual results; preserve the student's own understanding and authorship. |

## Coordination and safety rules

- Agree interfaces before parallel work: contract events/ABI, deployment identity, database projection, API response types, and error shapes.
- Assign isolated files/packages where possible; name one owner for shared files.
- Each task needs measurable acceptance criteria, commands, and a plain-language explanation for the student.
- Review every diff and run only the checks actually reported. Record exact versions and actual outcomes.
- Never send wallet secrets, API keys, or private user data to agents. `.env.example` uses placeholders only.
- Keep development on the local simulated chain. Do not add a DAO, token, NFT, or unrelated features.
