// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title MintList — On-chain whitelist / allowlist management
contract MintList {
    struct List {
        address owner;
        string name;
        string description;
        uint256 maxSpots;
        uint256 filledSpots;
        bool requiresApproval;
        bool isOpen; // open for requests
        uint256 createdAt;
    }

    List[] public lists;
    mapping(uint256 => mapping(address => bool)) public isApproved;
    mapping(uint256 => mapping(address => bool)) public hasPending;
    mapping(uint256 => address[]) public approved;
    mapping(uint256 => address[]) public pending;
    mapping(address => uint256[]) public myLists;
    uint256 public totalLists;

    event ListCreated(uint256 indexed id, address owner, string name, uint256 maxSpots);
    event SpotRequested(uint256 indexed id, address requester);
    event SpotApproved(uint256 indexed id, address addr);
    event SpotAdded(uint256 indexed id, address addr); // direct add

    function createList(
        string calldata name,
        string calldata description,
        uint256 maxSpots,
        bool requiresApproval
    ) external returns (uint256) {
        require(bytes(name).length > 0, "No name");
        require(maxSpots > 0, "Spots > 0");
        uint256 id = lists.length;
        lists.push(List(msg.sender, name, description, maxSpots, 0, requiresApproval, true, block.timestamp));
        myLists[msg.sender].push(id);
        totalLists++;
        emit ListCreated(id, msg.sender, name, maxSpots);
        return id;
    }

    function requestSpot(uint256 id) external {
        List storage l = lists[id];
        require(l.isOpen, "List closed");
        require(!isApproved[id][msg.sender], "Already approved");
        require(!hasPending[id][msg.sender], "Already pending");
        require(l.filledSpots < l.maxSpots, "Full");
        if (!l.requiresApproval) {
            isApproved[id][msg.sender] = true;
            approved[id].push(msg.sender);
            l.filledSpots++;
            emit SpotApproved(id, msg.sender);
        } else {
            hasPending[id][msg.sender] = true;
            pending[id].push(msg.sender);
            emit SpotRequested(id, msg.sender);
        }
    }

    function approveSpot(uint256 id, address addr) external {
        List storage l = lists[id];
        require(l.owner == msg.sender, "Not owner");
        require(hasPending[id][addr], "Not pending");
        require(l.filledSpots < l.maxSpots, "Full");
        hasPending[id][addr] = false;
        isApproved[id][addr] = true;
        approved[id].push(addr);
        l.filledSpots++;
        emit SpotApproved(id, addr);
    }

    function addDirect(uint256 id, address addr) external {
        List storage l = lists[id];
        require(l.owner == msg.sender, "Not owner");
        require(!isApproved[id][addr], "Already approved");
        require(l.filledSpots < l.maxSpots, "Full");
        isApproved[id][addr] = true;
        approved[id].push(addr);
        l.filledSpots++;
        emit SpotAdded(id, addr);
    }

    function closeList(uint256 id) external {
        require(lists[id].owner == msg.sender, "Not owner");
        lists[id].isOpen = false;
    }

    function getApproved(uint256 id) external view returns (address[] memory) { return approved[id]; }
    function getPending(uint256 id) external view returns (address[] memory) { return pending[id]; }
    function getMyListIds() external view returns (uint256[] memory) { return myLists[msg.sender]; }
    function total() external view returns (uint256) { return lists.length; }
}
