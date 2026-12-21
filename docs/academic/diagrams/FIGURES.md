# Numbered Diagram Sources

These Mermaid blocks and the generated class figure are the editable design sources for the report’s chapter-numbered Figures 5.1–5.6 and 6.1–6.6. Rendered SVG/PNG asset filenames retain `figure-1-<asset>` for compatibility. These diagrams explain the implementation and are not screenshots or test proof. The ER drawing shows principal relations; `CampaignDraft` and `EvidenceFile` are independently keyed and are not foreign-key linked to `Campaign` in the current Prisma schema.

## Figure 6.1 — System Architecture (rendered asset 1)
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
  Events --> Indexer[Reorg-aware event indexer]
  Indexer --> SQLite
  Escrow -->|Financial authority| Chain
```

## Figure 5.1 — Use-Case Diagram (rendered asset 2)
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

## Figure 5.2 — DFD Level 0 (Context Diagram; rendered asset 3)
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

## Figure 5.3 — DFD Level 1 (rendered asset 4)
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
  Logs --> P6[6. Index, project and reconcile]
  P6 --> DB[(SQLite read projection)]
```

## Figure 5.4 — ER Diagram (Current Schema; rendered asset 5)
```mermaid
erDiagram
  Deployment ||--o{ Block : records
  Deployment ||--o{ ChainEvent : contains
  Deployment ||--o{ Campaign : projects
  Campaign ||--o{ Milestone : has
  Campaign ||--o{ Contribution : receives
  Campaign ||--o{ Vote : records
  Campaign ||--o{ RefundClaim : records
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
  Vote { string id PK; string walletAddress; int attempt; boolean support; string weightWei }
  RefundClaim { string id PK; string walletAddress; string amountWei; string transactionHash }
  CampaignDraft { string id PK; string creator; string metadataHash; datetime expiresAt }
  EvidenceFile { string id PK; string campaignAddress; int milestoneNumber; string sha256 }
```

## Figure 6.2 — FundFlow Contract Class Diagram (rendered asset 12)
```mermaid
classDiagram
  class CampaignFactory {
    +createCampaign(goal, deadline, metadataHash, titles, allocationsBps)
    +campaignCount()
    +campaignAt(index)
    +campaignCountByCreator(creator)
    -campaigns: address[]
    -campaignsByCreator: mapping(address => address[])
  }
  class FundFlowEscrow {
    +creator: address payable
    +goal: uint256
    +deadline: uint64
    +metadataHash: bytes32
    +state: State
    +totalRaised: uint256
    +contribute()
    +finalizeFunding()
    +submitEvidence(hash, reference)
    +vote(approve)
    +withdrawCreatorFunds()
    +claimRefund()
  }
  CampaignFactory ..> FundFlowEscrow : deploys one per campaign
```

## Figure 6.3 — Smart-Contract Architecture (rendered asset 6)
```mermaid
flowchart LR
  Creator[Creator supplies fixed terms] --> Factory[CampaignFactory validates and deploys]
  Factory -->|One independent instance per campaign| EscrowA[FundFlowEscrow A]
  Factory -->|One independent instance per campaign| EscrowB[FundFlowEscrow B]
  Factory -->|CampaignCreated address and commitment| Events[Factory events]
```

## Figure 5.6 — Campaign State Diagram (rendered asset 7)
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

## Figure 5.5 — Milestone Activity Diagram (rendered asset 8)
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

## Figure 6.4 — Milestone Voting Sequence (rendered asset 9)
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

## Figure 6.5 — Refund Sequence (rendered asset 10)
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

## Figure 6.6 — Evidence Verification Sequence (rendered asset 11)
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
