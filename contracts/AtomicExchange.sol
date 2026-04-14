// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AtomicExchange
 * @dev Handles T+0 atomic settlements. Retail investors can swap a stablecoin (or MATIC) 
 * for tokenized fractional shares (RWA Tokens).
 */
contract AtomicExchange is ReentrancyGuard {
    
    // Mapping of RWA Token Address -> Price in base currency (e.g. USDC/USDT scaled to 1e18)
    mapping(address => uint256) public assetPrices;
    
    address public owner;
    IERC20 public baseCurrency;

    event PriceUpdated(address indexed asset, uint256 newPrice);
    event AtomicTradeExecuted(address indexed buyer, address indexed asset, uint256 amountToBuy, uint256 totalCost);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner callable");
        _;
    }

    constructor(address _baseCurrency) {
        owner = msg.sender;
        baseCurrency = IERC20(_baseCurrency);
    }

    /**
     * @dev The price oracle or backend intelligently sets the real-time stock price on-chain.
     */
    function updatePrice(address asset, uint256 newPrice) external onlyOwner {
        assetPrices[asset] = newPrice;
        emit PriceUpdated(asset, newPrice);
    }

    /**
     * @dev Executes a trade instantly. The buyer transfers base currency and immediately receives the RWA.
     * Overcomes T+2 settlement by enforcing atomicity: Both transfers must succeed in the same block.
     * @param asset The RWA Token contract address.
     * @param amountToBuy The amount of fractional shares to buy (in 1e18 notation).
     */
    function executeTrade(address asset, uint256 amountToBuy) external nonReentrant {
        uint256 currentPrice = assetPrices[asset];
        require(currentPrice > 0, "Asset price not set");

        // Calculate total cost (simplified math: Price * Amount / 1e18)
        uint256 totalCost = (amountToBuy * currentPrice) / 1e18;

        require(baseCurrency.allowance(msg.sender, address(this)) >= totalCost, "Insufficient allowance for trade");
        
        IERC20 rwaToken = IERC20(asset);
        require(rwaToken.balanceOf(address(this)) >= amountToBuy, "Exchange lacks liquidity for this asset");

        // Atomic swap
        // 1. Pull base currency from buyer
        require(baseCurrency.transferFrom(msg.sender, address(this), totalCost), "Base currency transfer failed");
        
        // 2. Push RWA to buyer
        require(rwaToken.transfer(msg.sender, amountToBuy), "RWA Token transfer failed");

        emit AtomicTradeExecuted(msg.sender, asset, amountToBuy, totalCost);
    }
    
    /**
     * @dev Allow protocol to withdraw collected base currency or tokens
     */
    function withdrawLiquidity(address token, uint256 amount) external onlyOwner {
        IERC20(token).transfer(owner, amount);
    }
}
