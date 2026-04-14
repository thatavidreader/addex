const { expect } = require("chai");
const { ethers } = require("hardhat");
const { performance } = require("perf_hooks");

describe("AD-DEX T+0 Atomic Settlement Simulator", function () {
  let MockUSDC, mockUSDC, RWAToken, rwaToken, AtomicExchange, exchange;
  let owner, buyer;

  before(async function () {
    [owner, buyer] = await ethers.getSigners();

    // 1. Deploy base currency (Mock USDC)
    // Using a standard ERC20. Since we don't have a MockUSDC contract, we deploy RWAToken as a mock generic ERC20 for USDC.
    const TokenFactory = await ethers.getContractFactory("RWAToken");
    mockUSDC = await TokenFactory.deploy("Mock USDC", "mUSDC", "USD", owner.address);

    // 2. Deploy RWA Token (Synthetic SBI)
    rwaToken = await TokenFactory.deploy("Synthetic SBI", "sSBI", "SBIN.NS", owner.address);

    // 3. Deploy Exchange
    const ExchangeFactory = await ethers.getContractFactory("AtomicExchange");
    exchange = await ExchangeFactory.deploy(await mockUSDC.getAddress());

    // 4. Setup mock balances
    const amountToMint = ethers.parseUnits("1000000", 18);
    await mockUSDC.mint(buyer.address, amountToMint);
    
    // Provide RWA liquidity to exchange
    const rwaLiquidity = ethers.parseUnits("10000", 18);
    await rwaToken.mint(await exchange.getAddress(), rwaLiquidity);
  });

  it("Should output precise GAS and LATENCY metrics for T+0 settlement", async function () {
    console.log("\n  ===============================================================");
    console.log("  [SIMULATION DATA] T+0 ATOMIC SETTLEMENT FOR RESEARCH PAPER");
    console.log("  ===============================================================");

    // Set SBI price (e.g., 750 USDC)
    const price = ethers.parseUnits("750", 18);
    await exchange.updatePrice(await rwaToken.getAddress(), price);
    
    const amountToBuy = ethers.parseUnits("10", 18); // Buying 10 shares
    
    // Buyer approves exchange to spend USDC
    const totalCost = ethers.parseUnits("7500", 18); // 10 * 750
    await mockUSDC.connect(buyer).approve(await exchange.getAddress(), totalCost);

    // Get balances before
    const buyerRwaBefore = await rwaToken.balanceOf(buyer.address);
    const buyerUsdcBefore = await mockUSDC.balanceOf(buyer.address);

    console.log(`  [PRE-TRADE] Buyer RWA Balance:    ${ethers.formatUnits(buyerRwaBefore, 18)} sSBI`);
    console.log(`  [PRE-TRADE] Buyer USDC Balance:   ${ethers.formatUnits(buyerUsdcBefore, 18)} USDC`);

    // EXECUTE TRADE AND MEASURE PRECISION LATENCY
    const start = performance.now();
    const tx = await exchange.connect(buyer).executeTrade(await rwaToken.getAddress(), amountToBuy);
    const receipt = await tx.wait(); // Mine the block
    const end = performance.now();

    const latency = end - start;

    // Get balances after
    const buyerRwaAfter = await rwaToken.balanceOf(buyer.address);
    const buyerUsdcAfter = await mockUSDC.balanceOf(buyer.address);

    console.log(`  [POST-TRADE] Buyer RWA Balance:   ${ethers.formatUnits(buyerRwaAfter, 18)} sSBI`);
    console.log(`  [POST-TRADE] Buyer USDC Balance:  ${ethers.formatUnits(buyerUsdcAfter, 18)} USDC`);
    console.log("\n  --- ARCHITECTURAL METRICS ---");
    console.log(`  > Action:             Simultaneous Execution of Custody Transfer & Payment`);
    console.log(`  > Transaction Hash:   ${receipt.hash}`);
    console.log(`  > Block Number:       ${receipt.blockNumber}`);
    console.log(`  > Latency (T+X):      ${latency.toFixed(2)} milliseconds (effectively T+0)`);
    console.log(`  > Gas Limit Used:     ${receipt.gasUsed.toString()} units`);
    
    // Calculate simulated gas cost on Polygon (assuming 30 Gwei)
    const simulatedGasPrice = ethers.parseUnits("30", "gwei");
    const maticCost = (BigInt(receipt.gasUsed) * simulatedGasPrice);
    console.log(`  > Polygon (MATIC) Gas Cost: ~${ethers.formatEther(maticCost)} MATIC`);
    console.log("  ===============================================================\n");

    expect(buyerRwaAfter).to.equal(amountToBuy);
  });
});
