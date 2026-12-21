# FundFlow Presentation — Exactly Six Slides

> Exactly-six-slide Markdown content source. Genuine local screenshots are available in `presentation/screenshots/`; Slide 5 uses a labeled top-viewport crop of the campaign-detail capture for readable application evidence.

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
**Genuine application screenshot:** `screenshots/08-campaign-detail-slide-crop.png`, a labeled top-viewport crop of the Playwright capture `screenshots/06-campaign-detail.png`. It shows the campaign detail screen, metadata verification, escrow address, funding values and contribution interface. The crop does not add or alter application data.

## Slide 6 — Conclusion and Future Scope
- Demonstrates staged escrow, voting and contract-enforced refund rules.
- Limitations: local prototype; evidence integrity is not evidence truth; weighted voting favors larger contributors; no independent audit.
- Future work: durable sessions, production-grade evidence/indexer operations, accessibility review, property-based testing and independent security review.
