# FundFlow Presentation — Exactly Six Slides

> Exactly-six-slide Markdown content source. Genuine local screenshots are available in `presentation/screenshots/`; place `screenshots/06-campaign-detail.png` on Slide 5 when exporting to an office presentation format.

## Slide 1 — Title
**FundFlow**  
*A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum*  
[Student name] · [Course] · [College]

## Slide 2 — Problem Statement
- Contributors may have limited visibility into how campaign funds are released.
- All-at-once distribution can make milestone accountability harder.
- Need transparent rules for approval, failed milestones and refunds.
- This is a focused problem statement, not a claim about every existing platform.

## Slide 3 — Solution
- Independent ETH escrow for each campaign.
- Fixed milestone schedule; creator commits evidence digest.
- Contributors vote with contribution-weighted power.
- 50% participation quorum; approval requires yes > no.
- Failed fundraising or halted milestones enable proportional refunds.

## Slide 4 — Technology Used
- Solidity, Ethereum Virtual Machine, Hardhat local chain
- React 19, TypeScript, Vite
- Wagmi, Viem
- Express, Prisma, SQLite
- React Three Fiber, Three.js
- Vitest, Hardhat tests, Playwright

## Slide 5 — System Working
**Flow:** Creator → Factory → Independent Escrow → Contributions → Evidence → Weighted Vote → Release or Refund

**Architecture:** Browser/wallet ↔ contracts on local chain; API ↔ SQLite projection and off-chain evidence. Contract is financial authority; SQLite is rebuildable display data.

**Genuine application screenshot:** `screenshots/06-campaign-detail.png`, captured from the local app by Playwright (not a mockup).

**Demo:** Create campaign → contribute → submit evidence → vote → withdraw/refund.

## Slide 6 — Conclusion and Future Scope
- Demonstrates staged escrow, voting and contract-enforced refund rules.
- Limitations: local prototype; evidence integrity is not evidence truth; weighted voting favors larger contributors; no independent audit.
- Future work: finish reorg-aware projection indexing/replay, complete the evidence-to-verification flow, accessibility review, independent security review.
