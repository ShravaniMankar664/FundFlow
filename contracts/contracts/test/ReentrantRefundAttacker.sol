// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IRefundEscrow {
    function contribute() external payable;
    function claimRefund() external;
}

/// @dev Test-only receiver that attempts a second refund from its ETH callback.
contract ReentrantRefundAttacker {
    IRefundEscrow public immutable escrow;
    bool public nestedClaimSucceeded;

    constructor(address escrow_) { escrow = IRefundEscrow(escrow_); }

    function contribute() external payable { escrow.contribute{value: msg.value}(); }
    function claim() external { escrow.claimRefund(); }

    receive() external payable {
        try escrow.claimRefund() { nestedClaimSucceeded = true; }
        catch { /* The nested attempt is expected to fail. */ }
    }
}
