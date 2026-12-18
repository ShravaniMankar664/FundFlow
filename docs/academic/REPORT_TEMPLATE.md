# FundFlow Project Report Template

**Formatting:** Times New Roman; body 12 pt; main headings 16 pt bold; subheadings 14 pt bold; 1.5 line spacing; justified body text; page number bottom-center or bottom-right. Use numbered headings and captions. Replace every bracketed placeholder. Obtain institutional approval before treating templates as signed documents.

## Cover Page

**FundFlow: A Milestone-Escrow Crowdfunding Platform with Contributor-Governed Fund Release on Ethereum**  
Project report submitted to [College / University]  
For [Degree / Course]  
By [Student name] · [Registration number]  
Supervisor: [Name] · Academic year: [Year]

## Certificate Template

This is to certify that [Student name] has completed the project titled “[Official title]” under my supervision during [period]. This certificate is a template and is valid only after review and signature by authorized college personnel.

Supervisor: [Name/signature] · Head of Department: [Name/signature] · Date: [Date]

## Declaration

I, [Student name], declare that this report describes my project work and identifies sources used. I will replace this statement with the institution's required declaration and sign it only after verifying its requirements.

## Acknowledgement

[Student-written acknowledgement. Do not include names or approvals without the person's consent.]

## Abstract

FundFlow is a local Ethereum application prototype for milestone-based crowdfunding. A factory deploys a separate ETH escrow for each campaign. Campaign terms include a goal, deadline and ordered milestone allocations. After successful funding, a creator submits an evidence digest and reference. Contributors vote with weight based on their recorded contribution; at least 50 percent of eligible weight must participate, and approval requires yes weight to exceed no weight. The contract releases approved allocations through a creator withdrawal and enables proportional refunds when funding fails or a campaign halts. A React web application uses Wagmi and Viem to interact with the contracts. An Express API and SQLite database support off-chain application records; they are not authoritative for fund ownership. The prototype runs on a local development chain and is not suitable for real funds. Hash matching checks file integrity only and cannot establish the truth of evidence.

## Contents and lists

Generate the table of contents, list of figures and list of tables after pagination. Number figures as Figure 1.1, Figure 1.2; tables as Table 1.1, Table 1.2. Add actual screenshots only after capturing them from the running app, with date and route noted.

## Numbered report chapters

1. Introduction: background, problem, motivation, objectives and scope.
2. Existing and Proposed Systems: balanced comparison, proposed workflow and limitations.
3. Feasibility and Requirements: functional/non-functional requirements and verified runtime requirements.
4. Architecture and Design: system architecture, factory/escrow, API, database, frontend, roles and lifecycle. Insert numbered, reviewed diagrams.
5. Implementation: contract functions and events; backend routes and data; UI transaction flow; evidence handling.
6. Testing and Results: include command, date, environment, actual result and blockers. Never copy historical results as current runs.
7. Security and Limitations: threat model, exact-wei accounting, reentrancy controls, local-only scope, no independent audit, evidence truth limits, voting concentration and indexer completeness.
8. Conclusion and Future Scope.
9. References: Solidity docs, Ethereum docs, Hardhat, React, Wagmi/Viem, Express, Prisma, SQLite and any sources actually consulted.

## Figures to produce and explain

Figure 1.1 System architecture; Figure 1.2 Use-case diagram; Figure 1.3 DFD Level 0; Figure 1.4 DFD Level 1; Figure 1.5 ER diagram; Figure 1.6 Contract architecture; Figure 1.7 Campaign lifecycle; Figure 1.8 Activity diagram; Figure 1.9 Milestone voting sequence; Figure 1.10 Refund sequence; Figure 1.11 Evidence verification sequence. Add actual application screenshots as subsequent numbered figures. Do not label diagrams or screenshots as tested evidence unless they were generated from the actual implementation.
