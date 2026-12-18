# Numbered Diagram Sources

These Mermaid figures describe the implemented design and are diagrams, not screenshots or proof of test execution. Render each block with Mermaid-compatible tooling, keep captions, and cite figures in report text. Adapt the ER figure to show the current schema accurately; `CampaignDraft` and `EvidenceFile` are not foreign-key linked to `Campaign` in the current Prisma schema.

## Figure 1.1 — System Architecture
```mermaid
flowchart LR
  User[Creator or contributor] --> Browser[React + TypeScript browser]
  Browser -->|Read calls and signed transactions| Wallet[Injected wallet]
  Wallet -->|JSON-RPC| Chain[Local EVM chain]
  Chain --> Factory[CampaignFactory]
  Factory --> Escrow[Independent FundFlowEscrow]
  Browser -->|Authenticated metadata/evidence requests| API[Express API]
  API --> SQLite[(Prisma + SQLite)]
  API --> Files[Local evidence files]
  Chain --> Events[Contract logs]
  Events --> Indexer[Raw event scanner]
  Indexer --> SQLite
  Escrow -->|Financial authority| Chain
```

## Figure 1.2 — Use-Case Diagram
```mermaid
flowchart LR
  Creator[Creator] --> Create((Create campaign))
  Creator --> Evidence((Submit evidence))
  Creator --> Withdraw((Withdraw approved funds))
  Contributor[Contributor] --> Contribute((Contribute ETH))
  Contributor --> Vote((Vote on milestone))
  Contributor --> Refund((Claim eligible refund))
  Caller[Any caller] --> Finalize((Finalize after deadline))
  Caller --> Halt((Trigger overdue halt))
  Create --> Contract[Factory and escrow]
  Evidence --> Contract
  Contribute --> Contract
  Vote --> Contract
  Withdraw --> Contract
  Refund --> Contract
  Finalize --> Contract
  Halt --> Contract
```

## Figure 1.3 — DFD Level 0 (Context Diagram)
```mermaid
flowchart LR
  Creator[Creator] -->|Terms, evidence, withdrawal request| FF((FundFlow system))
  Contributor[Contributor] -->|ETH, vote, refund request| FF
  Wallet[Wallet] <-->|Signed transactions and receipts| FF
  FF <-->|Campaign metadata and evidence file| API[Local API]
  API <--> DB[(SQLite projection)]
  FF -->|Public contract events| Chain[Local EVM chain]
  Chain -->|Contract state and receipts| FF
```

## Figure 1.4 — DFD Level 1
```mermaid
flowchart LR
  Creator --> P1[1. Create campaign]
  P1 --> F[Factory]
  F --> E[Campaign escrow]
  Contributor --> P2[2. Contribute]
  P2 --> E
  Creator --> P3[3. Upload and commit evidence]
  P3 --> API[API auth and file storage]
  API --> H[SHA-256 digest]
  H --> E
  Contributor --> P4[4. Vote]
  P4 --> E
  E --> P5[5. Release or halt/refund]
  P5 --> Wallet[Creator/contributor wallet]
  E --> Logs[Events]
  Logs --> P6[6. Index raw logs]
  P6 --> DB[(SQLite projection)]
```

## Figure 1.5 — ER Diagram (Current Schema)
```mermaid
erDiagram
  Deployment ||--o{ Block : records
  Deployment ||--o{ ChainEvent : contains
  Deployment ||--o{ Campaign : projects
  Campaign ||--o{ Milestone : has
  Campaign ||--o{ Contribution : receives
  Campaign ||--o{ Vote : records
  Deployment {
    string id PK
    string chainId
    string genesisBlockHash
    string factoryAddress
    string runId
    bigint indexedThrough
  }
  Block { string id PK; bigint number; string hash; string parentHash }
  ChainEvent { string id PK; string transactionHash; int logIndex; string payloadJson }
  Campaign { string address PK; string creator; string metadataHash; string goalWei; string status }
  Milestone { string id PK; int number; int allocationBps; string state }
  Contribution { string id PK; string walletAddress; string amountWei; string transactionHash }
  Vote { string id PK; string walletAddress; boolean support; string weightWei }
  CampaignDraft { string id PK; string creator; string metadataHash; datetime expiresAt }
  EvidenceFile { string id PK; string campaignAddress; int milestoneNumber; string sha256 }
```

## Figure 1.6 — Smart-Contract Architecture
```mermaid
classDiagram
  class CampaignFactory {
    +createCampaign(goal, deadline, metadataHash, titles, allocationsBps)
    +campaignCount()
    +campaignAt(index)
    +CampaignCreated event
  }
  class FundFlowEscrow {
    +contribute()
    +finalizeFunding()
    +submitEvidence(hash, reference)
    +vote(approve)
    +finalizeVote()
    +withdrawCreatorFunds()
    +claimRefund()
    +immutable creator/goal/deadline/schedule
  }
  CampaignFactory ..> FundFlowEscrow : deploys one per campaign
```

## Figure 1.7 — Campaign State Diagram
```mermaid
stateDiagram-v2
  [*] --> Funding
  Funding --> Cancelled: creator cancels before any contribution
  Funding --> Halted: deadline and goal missed
  Funding --> Active: deadline reached and goal met
  Active --> Active: first attempt rejected / retry available
  Active --> Halted: second attempt fails or submission overdue
  Active --> Completed: all milestones approved
  Halted --> RefundClaims: fixed refund pool enabled
```

## Figure 1.8 — Milestone Activity Diagram
```mermaid
flowchart TD
  Start([Funding succeeds]) --> Deadline[Start submission window]
  Deadline --> Submit{Creator submits evidence before deadline?}
  Submit -->|No| Halt[Halt and fix refund pool]
  Submit -->|Yes| Vote[Contributors vote once per attempt]
  Vote --> Ended{Vote ends or decisive result?}
  Ended --> Decide{Quorum at least 50% and yes > no?}
  Decide -->|Yes| Release[Make allocation claimable]
  Release --> Last{Final milestone?}
  Last -->|Yes| Complete([Completed])
  Last -->|No| Deadline
  Decide -->|No, first attempt| Retry[Allow one retry; reset tally]
  Retry --> Submit
  Decide -->|No, second attempt| Halt
```

## Figure 1.9 — Milestone Voting Sequence
```mermaid
sequenceDiagram
  participant Creator
  participant Wallet
  participant Escrow
  participant Contributor
  Creator->>Wallet: Request evidence commitment transaction
  Wallet->>Escrow: submitEvidence(hash, reference)
  Escrow-->>Contributor: EvidenceSubmitted event
  Contributor->>Wallet: Approve or reject
  Wallet->>Escrow: vote(approve)
  Escrow->>Escrow: Add fixed contribution weight
  Escrow->>Escrow: Check quorum and strict yes > no
  Escrow-->>Creator: Approved allocation becomes claimable
  Creator->>Escrow: withdrawCreatorFunds()
```

## Figure 1.10 — Refund Sequence
```mermaid
sequenceDiagram
  participant Caller
  participant Escrow
  participant Contributor
  Caller->>Escrow: finalize funding or trigger overdue halt
  Escrow->>Escrow: Freeze refund pool and total-raised denominator
  Contributor->>Escrow: claimRefund()
  Escrow->>Escrow: Mark claimed, calculate floor(pool × share / denominator)
  Escrow-->>Contributor: Transfer ETH
```

## Figure 1.11 — Evidence Verification Sequence
```mermaid
sequenceDiagram
  participant Creator
  participant Browser
  participant API
  participant Wallet
  participant Escrow
  Creator->>Browser: Select evidence file
  Browser->>API: Authenticated raw file upload
  API->>API: Validate bytes/type/size; compute SHA-256
  API-->>Browser: File reference and digest
  Browser->>Wallet: Request evidence commitment
  Wallet->>Escrow: submitEvidence(digest, reference)
  Browser->>Browser: Hash candidate file bytes
  Browser->>Escrow: Read committed milestone digest
  Escrow-->>Browser: On-chain commitment
  Browser->>Browser: Compare digests and show MATCH/NO MATCH
  Note over Browser,Escrow: A match proves byte integrity, not that claims are true.
```
