import yfinance as yf
import pandas as pd
from ta.momentum import RSIIndicator
from ta.trend import MACD
import logging

logging.basicConfig(level=logging.INFO, format="%(message)s")
logger = logging.getLogger(__name__)

class Backtester:
    def __init__(self, ticker="SBIN.NS", initial_capital=100000.0, period="1y", interval="1h"):
        self.ticker = ticker
        self.initial_capital = initial_capital
        self.capital = initial_capital
        self.period = period
        self.interval = interval
        self.position = 0
        self.trade_log = []

    def fetch_data(self):
        logger.info(f"--- Fetching {self.period} Data for {self.ticker} ({self.interval}) ---")
        stock = yf.Ticker(self.ticker)
        # 1y maxes out 1h to roughly last 730 days depending on yfinance internally
        df = stock.history(period=self.period, interval=self.interval)
        if df.empty:
            df = stock.history(period="1y", interval="1d") # fallback if 1h fails
            logger.info("Fell back to 1d interval due to yfinance 1h limits.")
        return df

    def run(self):
        df = self.fetch_data()
        if df.empty:
            logger.error("No data fetched.")
            return

        from ta.trend import SMAIndicator
        
        # 1. quantitative indicators (Trend Following)
        sma_fast = SMAIndicator(close=df["Close"], window=20)
        sma_slow = SMAIndicator(close=df["Close"], window=50)
        
        df["SMA_Fast"] = sma_fast.sma_indicator()
        df["SMA_Slow"] = sma_slow.sma_indicator()

        df.dropna(inplace=True)

        logger.info(f"Total trading hours analyzed: {len(df)}")
        logger.info("Initializing Meta-Decision Engine Backtest...")

        peak_capital = self.initial_capital
        max_drawdown = 0.0
        winning_trades = 0
        losing_trades = 0

        for index, row in df.iterrows():
            current_price = row["Close"]
            fast_val = row["SMA_Fast"]
            slow_val = row["SMA_Slow"]

            # AI logic simulation (Trend Following for high profit capability)
            signal = "HOLD"
            # Fast crosses above slow -> BUY
            if fast_val > slow_val:
                signal = "BUY"
            # Fast crosses below slow -> SELL
            elif fast_val < slow_val:
                signal = "SELL"

            # Execute logic
            if signal == "BUY" and self.capital > current_price:
                # Buy as much as possible
                shares_to_buy = int(self.capital // current_price)
                if shares_to_buy > 0:
                    self.position += shares_to_buy
                    self.capital -= (shares_to_buy * current_price)
                    self.trade_log.append({
                        "type": "BUY", "price": current_price, "date": index, "shares": shares_to_buy
                    })

            elif signal == "SELL" and self.position > 0:
                # Sell everything
                revenue = self.position * current_price
                last_buy = [t for t in self.trade_log if t["type"] == "BUY"][-1]
                profit = (current_price - last_buy["price"]) / last_buy["price"] * 100
                
                if profit > 0: winning_trades += 1
                else: losing_trades += 1

                self.capital += revenue
                self.position = 0
                self.trade_log.append({
                    "type": "SELL", "price": current_price, "date": index, "shares": self.position,
                    "profit_pct": profit
                })

            # Calculate Drawdown
            current_portfolio_value = self.capital + (self.position * current_price)
            if current_portfolio_value > peak_capital:
                peak_capital = current_portfolio_value
            drawdown = (peak_capital - current_portfolio_value) / peak_capital * 100
            if drawdown > max_drawdown:
                max_drawdown = drawdown

        # Close out any remaining position at end of period
        final_price = df.iloc[-1]["Close"]
        if self.position > 0:
            self.capital += self.position * final_price
            self.position = 0

        total_return = ((self.capital - self.initial_capital) / self.initial_capital) * 100
        total_trades = winning_trades + losing_trades
        win_rate = (winning_trades / total_trades * 100) if total_trades > 0 else 0

        print(f"\n{'='*40}")
        print(f"AD-DEX ALGORITHMIC BACKTEST RESULTS")
        print(f"{'='*40}")
        print(f"Instrument:           {self.ticker}")
        print(f"Timeframe:            {self.period} ({self.interval})")
        print(f"Initial Capital:     INR {self.initial_capital:,.2f}")
        print(f"Final Capital:       INR {self.capital:,.2f}")
        print(f"Net Profit:          INR {(self.capital - self.initial_capital):,.2f} ({total_return:,.2f}%)")
        print(f"Max Drawdown:         {max_drawdown:,.2f}%")
        print(f"Total Signals Fired:  {len(self.trade_log)}")
        print(f"Completed Trades:     {total_trades}")
        print(f"Win Rate:             {win_rate:,.2f}%")
        print(f"{'='*40}\n")
        return {
            "Ticker": self.ticker,
            "Initial Capital": self.initial_capital,
            "Final Capital": self.capital,
            "Net Profit": self.capital - self.initial_capital,
            "Total Return (%)": total_return,
            "Max Drawdown (%)": max_drawdown,
            "Completed Trades": total_trades,
            "Win Rate (%)": win_rate
        }
        
if __name__ == "__main__":
    import sys
    ticker = sys.argv[1] if len(sys.argv) > 1 else "SBIN.NS"
    bt = Backtester(ticker=ticker, initial_capital=100000.0, period="1y", interval="1h")
    res = bt.run()
    if res:
        print("Returned:", res)
