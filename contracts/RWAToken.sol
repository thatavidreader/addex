// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RWAToken
 * @dev Represents a real-world asset (e.g., an equity share) tokenized on the blockchain.
 * By using the ERC20 standard and setting decimals to 18 (default), 
 * it natively supports deep fractionalization of high-value stocks.
 */
contract RWAToken is ERC20, Ownable {
    string public underlyingAssetTicker;

    constructor(
        string memory name, 
        string memory symbol, 
        string memory _underlyingAssetTicker,
        address initialOwner
    ) ERC20(name, symbol) Ownable(initialOwner) {
        underlyingAssetTicker = _underlyingAssetTicker;
    }

    /**
     * @dev Mint new RWA tokens when physical shares are locked in the real-world vault/custodian.
     * Only the owner (the protocol / custodian) can mint.
     */
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Burn RWA tokens when redeeming for the physical share.
     */
    function burn(uint256 amount) public {
        _burn(msg.sender, amount);
    }
}
