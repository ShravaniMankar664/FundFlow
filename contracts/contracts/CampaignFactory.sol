// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {FundFlowEscrow} from "./FundFlowEscrow.sol";

/// @notice Deploys a separate, non-upgradeable escrow for each campaign.
contract CampaignFactory {
    address[] private campaigns;
    mapping(address => address[]) private campaignsByCreator;
    event CampaignCreated(address indexed creator, address indexed escrow, uint256 indexed campaignIndex, uint256 goal, uint64 deadline, bytes32 metadataHash);

    function createCampaign(uint256 goal, uint64 deadline, bytes32 metadataHash, string[] calldata titles, uint16[] calldata allocationsBps)
        external returns (address escrow)
    {
        FundFlowEscrow deployed = new FundFlowEscrow(payable(msg.sender), goal, deadline, metadataHash, titles, allocationsBps);
        escrow = address(deployed);
        campaigns.push(escrow);
        campaignsByCreator[msg.sender].push(escrow);
        emit CampaignCreated(msg.sender, escrow, campaigns.length - 1, goal, deadline, metadataHash);
    }

    function campaignCount() external view returns (uint256) { return campaigns.length; }
    function campaignAt(uint256 index) external view returns (address) { return campaigns[index]; }
    function campaignCountByCreator(address creator) external view returns (uint256) { return campaignsByCreator[creator].length; }
    function campaignByCreatorAt(address creator, uint256 index) external view returns (address) { return campaignsByCreator[creator][index]; }
}
