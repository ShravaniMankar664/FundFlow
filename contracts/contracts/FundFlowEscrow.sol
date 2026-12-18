// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

/// @title FundFlowEscrow
/// @notice One isolated ETH escrow for one campaign. Rules are fixed at deployment.
/// @dev Money is accounted for in wei. The backend and frontend are never authoritative.
contract FundFlowEscrow is ReentrancyGuard {
    uint256 public constant BPS_DENOMINATOR = 10_000;
    uint256 public constant MAX_MILESTONES = 10;
    uint256 public constant VOTING_WINDOW = 7 days;
    uint256 public constant SUBMISSION_WINDOW = 30 days;

    enum State { Funding, Active, Halted, Completed, Cancelled }
    enum MilestoneStatus { Waiting, Submitted, Approved, Failed }

    struct Milestone {
        string title;
        uint16 allocationBps;
        bytes32 evidenceHash;
        string evidenceReference;
        uint64 voteEndsAt;
        uint8 attempts;
        MilestoneStatus status;
        uint256 yesWeight;
        uint256 noWeight;
        uint256 participationWeight;
    }

    address public immutable factory;
    address payable public immutable creator;
    uint256 public immutable goal;
    uint64 public immutable deadline;
    bytes32 public immutable metadataHash;
    uint256 public immutable totalMilestones;
    State public state;
    uint256 public totalRaised;
    uint256 public currentMilestone;
    uint256 public approvedAllocations;
    uint256 public creatorClaimable;
    uint256 public totalEligibleWeight;
    uint64 public nextSubmitBy;
    uint256 public refundPool;
    uint256 public refundDenominator;
    bool public refundsEnabled;

    mapping(address => uint256) public contributionOf;
    mapping(uint256 => mapping(uint8 => mapping(address => bool))) public hasVoted;
    mapping(address => bool) public hasClaimedRefund;
    mapping(uint256 => Milestone) private milestones;

    event ContributionReceived(address indexed contributor, uint256 amount, uint256 totalRaised);
    event FundingFinalized(bool successful, uint256 totalRaised);
    event CampaignCancelled(address indexed creator);
    event EvidenceSubmitted(uint256 indexed milestone, bytes32 indexed evidenceHash, string evidenceReference, uint8 attempt);
    event VoteCast(uint256 indexed milestone, address indexed voter, bool approve, uint256 weight);
    event MilestoneResolved(uint256 indexed milestone, bool approved, uint256 yesWeight, uint256 noWeight, uint256 participationWeight);
    event CreatorWithdrawal(address indexed creator, uint256 amount);
    event RefundClaimed(address indexed contributor, uint256 amount);
    event CampaignHalted(uint256 indexed milestone, uint256 refundPool);
    event CampaignCompleted(uint256 totalReleased);

    error OnlyCreator();
    error InvalidConfiguration();
    error WrongState();
    error TooEarly();
    error TooLate();
    error CreatorCannotContribute();
    error NoContribution();
    error AlreadyVoted();
    error AlreadyClaimed();
    error TransferFailed();
    error InvalidMilestone();

    /// @param titles Short immutable milestone names, in release order.
    /// @param allocationsBps Shares of total raised; must add to exactly 10,000.
    constructor(
        address payable creator_, uint256 goal_, uint64 deadline_, bytes32 metadataHash_,
        string[] memory titles, uint16[] memory allocationsBps
    ) {
        if (creator_ == address(0) || goal_ == 0 || deadline_ <= block.timestamp || metadataHash_ == bytes32(0) ||
            titles.length == 0 || titles.length > MAX_MILESTONES || titles.length != allocationsBps.length) {
            revert InvalidConfiguration();
        }
        uint256 totalBps;
        for (uint256 i; i < titles.length; ++i) {
            if (bytes(titles[i]).length == 0 || bytes(titles[i]).length > 100 || allocationsBps[i] == 0) {
                revert InvalidConfiguration();
            }
            totalBps += allocationsBps[i];
            milestones[i].title = titles[i];
            milestones[i].allocationBps = allocationsBps[i];
            milestones[i].status = MilestoneStatus.Waiting;
        }
        if (totalBps != BPS_DENOMINATOR) revert InvalidConfiguration();
        factory = msg.sender;
        creator = creator_;
        goal = goal_;
        deadline = deadline_;
        metadataHash = metadataHash_;
        totalMilestones = titles.length;
        state = State.Funding;
    }

    modifier onlyCreator() { if (msg.sender != creator) revert OnlyCreator(); _; }

    function milestone(uint256 index) external view returns (Milestone memory) {
        if (index >= totalMilestones) revert InvalidMilestone();
        return milestones[index];
    }

    function contribute() external payable {
        if (state != State.Funding) revert WrongState();
        if (block.timestamp >= deadline) revert TooLate();
        if (msg.sender == creator) revert CreatorCannotContribute();
        if (msg.value == 0) revert InvalidConfiguration();
        contributionOf[msg.sender] += msg.value;
        totalRaised += msg.value;
        emit ContributionReceived(msg.sender, msg.value, totalRaised);
    }

    /// @notice Permissionless so a creator cannot prevent refund eligibility after the deadline.
    function finalizeFunding() external {
        if (state != State.Funding) revert WrongState();
        if (block.timestamp < deadline) revert TooEarly();
        if (totalRaised < goal) {
            _halt(0);
            emit FundingFinalized(false, totalRaised);
        } else {
            state = State.Active;
            totalEligibleWeight = totalRaised;
            nextSubmitBy = uint64(block.timestamp + SUBMISSION_WINDOW);
            emit FundingFinalized(true, totalRaised);
        }
    }

    /// @notice Creator can cancel only before any contribution exists.
    function cancelBeforeFunding() external onlyCreator {
        if (state != State.Funding || totalRaised != 0) revert WrongState();
        state = State.Cancelled;
        emit CampaignCancelled(creator);
    }

    function submitEvidence(bytes32 evidenceHash, string calldata reference_) external onlyCreator {
        if (state != State.Active) revert WrongState();
        if (block.timestamp >= nextSubmitBy) revert TooLate();
        if (bytes(reference_).length == 0 || bytes(reference_).length > 200) revert InvalidConfiguration();
        Milestone storage m = milestones[currentMilestone];
        if ((m.status != MilestoneStatus.Waiting && m.status != MilestoneStatus.Failed) || m.attempts >= 2 || evidenceHash == bytes32(0)) revert WrongState();
        m.attempts += 1;
        m.evidenceHash = evidenceHash;
        m.evidenceReference = reference_;
        m.status = MilestoneStatus.Submitted;
        m.voteEndsAt = uint64(block.timestamp + VOTING_WINDOW);
        emit EvidenceSubmitted(currentMilestone, evidenceHash, reference_, m.attempts);
    }

    function vote(bool approve) external {
        if (state != State.Active) revert WrongState();
        Milestone storage m = milestones[currentMilestone];
        if (m.status != MilestoneStatus.Submitted) revert WrongState();
        if (block.timestamp >= m.voteEndsAt) revert TooLate();
        uint256 weight = contributionOf[msg.sender];
        if (weight == 0) revert NoContribution();
        if (hasVoted[currentMilestone][m.attempts][msg.sender]) revert AlreadyVoted();
        hasVoted[currentMilestone][m.attempts][msg.sender] = true;
        m.participationWeight += weight;
        if (approve) m.yesWeight += weight; else m.noWeight += weight;
        emit VoteCast(currentMilestone, msg.sender, approve, weight);
        // Resolve early only when remaining non-voters cannot change either the quorum or result.
        if (_quorumMet(m.participationWeight) &&
            m.yesWeight > m.noWeight + (totalEligibleWeight - m.participationWeight)) _resolve(true);
        else if (_quorumMet(m.participationWeight) &&
            m.noWeight >= m.yesWeight + (totalEligibleWeight - m.participationWeight)) _resolve(false);
    }

    function finalizeVote() external {
        Milestone storage m = milestones[currentMilestone];
        if (state != State.Active || m.status != MilestoneStatus.Submitted) revert WrongState();
        if (block.timestamp < m.voteEndsAt) revert TooEarly();
        bool passed = _quorumMet(m.participationWeight) && m.yesWeight > m.noWeight;
        _resolve(passed);
    }

    /// @notice Anyone can trigger timeout handling; creator silence cannot trap contributions.
    function finalizeOverdueSubmission() external {
        if (state != State.Active || block.timestamp < nextSubmitBy) revert WrongState();
        MilestoneStatus statusNow = milestones[currentMilestone].status;
        if (statusNow != MilestoneStatus.Waiting &&
            !(statusNow == MilestoneStatus.Failed && milestones[currentMilestone].attempts < 2)) revert WrongState();
        _halt(currentMilestone);
    }

    function withdrawCreatorFunds() external onlyCreator nonReentrant {
        uint256 amount = creatorClaimable;
        if (amount == 0) revert InvalidConfiguration();
        creatorClaimable = 0;
        (bool ok,) = creator.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit CreatorWithdrawal(creator, amount);
    }

    function claimRefund() external nonReentrant {
        if (!refundsEnabled) revert WrongState();
        uint256 contributed = contributionOf[msg.sender];
        if (contributed == 0) revert NoContribution();
        if (hasClaimedRefund[msg.sender]) revert AlreadyClaimed();
        hasClaimedRefund[msg.sender] = true;
        // Full-precision mulDiv avoids overflowing the intermediate product.
        uint256 amount = Math.mulDiv(refundPool, contributed, refundDenominator);
        (bool ok,) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit RefundClaimed(msg.sender, amount);
    }

    function _resolve(bool passed) private {
        Milestone storage m = milestones[currentMilestone];
        emit MilestoneResolved(currentMilestone, passed, m.yesWeight, m.noWeight, m.participationWeight);
        if (!passed) {
            m.status = MilestoneStatus.Failed;
            if (m.attempts < 2) { m.yesWeight = 0; m.noWeight = 0; m.participationWeight = 0; }
            if (m.attempts >= 2) _halt(currentMilestone);
            else nextSubmitBy = uint64(block.timestamp + SUBMISSION_WINDOW);
            return;
        }
        m.status = MilestoneStatus.Approved;
        uint256 allocation = currentMilestone + 1 == totalMilestones
            ? totalRaised - approvedAllocations
            : Math.mulDiv(totalRaised, m.allocationBps, BPS_DENOMINATOR);
        approvedAllocations += allocation;
        creatorClaimable += allocation;
        ++currentMilestone;
        if (currentMilestone == totalMilestones) {
            state = State.Completed;
            emit CampaignCompleted(approvedAllocations);
        } else {
            nextSubmitBy = uint64(block.timestamp + SUBMISSION_WINDOW);
        }
    }

    function _halt(uint256 milestoneIndex) private {
        state = State.Halted;
        refundsEnabled = true;
        refundDenominator = totalRaised;
        refundPool = totalRaised - approvedAllocations;
        emit CampaignHalted(milestoneIndex, refundPool);
    }

    /// @dev Ceiling division avoids multiplying a large wei total by two.
    function _quorumMet(uint256 participationWeight) private view returns (bool) {
        uint256 requiredWeight = totalEligibleWeight / 2 + totalEligibleWeight % 2;
        return participationWeight >= requiredWeight;
    }
}
