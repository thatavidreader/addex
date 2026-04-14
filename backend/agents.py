import yfinance as yf
import pandas as pd
from ta.momentum import RSIIndicator
from ta.trend import MACD
import requests
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class QuantitativeAgent:
    def __init__(self, ticker: str, period: str = "3mo", interval: str = "1d"):
        self.ticker = ticker
        self.period = period
        self.interval = interval

    def fetch_data(self) -> pd.DataFrame:
        """Fetch historical price action data for the asset."""
        # Ensure NSE suffix for Indian stocks if not provided
        if not self.ticker.endswith(".NS") and not self.ticker.endswith(".BO"):
            self.ticker = f"{self.ticker}.NS"
            
        logger.info(f"Fetching data for {self.ticker}")
        stock = yf.Ticker(self.ticker)
        df = stock.history(period=self.period, interval=self.interval)
        return df

    def compute_indicators(self, df: pd.DataFrame) -> dict:
        """Compute technical indicators: RSI, MACD, etc."""
        if df.empty or len(df) < 50:
            return {"error": "Not enough data to compute indicators"}

        # Calculate RSI
        rsi_indicator = RSIIndicator(close=df["Close"], window=14)
        df["RSI"] = rsi_indicator.rsi()

        # Calculate MACD
        macd_indicator = MACD(close=df["Close"], window_slow=26, window_fast=12, window_sign=9)
        df["MACD"] = macd_indicator.macd()
        df["MACD_Signal"] = macd_indicator.macd_signal()

        # Get latest values
        latest = df.iloc[-1]
        
        rsi_val = latest["RSI"]
        macd_val = latest["MACD"]
        macd_sig = latest["MACD_Signal"]

        # Basic signal logic
        signal = "HOLD"
        confidence = 50.0

        if rsi_val < 45 and macd_val > macd_sig:
            signal = "BUY"
            confidence = 80.0
        elif rsi_val > 55 and macd_val < macd_sig:
            signal = "SELL"
            confidence = 80.0

        return {
            "current_price": round(latest["Close"], 2),
            "rsi_14": round(rsi_val, 2),
            "macd": round(macd_val, 2),
            "macd_signal": round(macd_sig, 2),
            "quant_signal": signal,
            "quant_confidence": confidence
        }

class SentimentAgent:
    def __init__(self, hf_api_key: str = None):
        self.api_key = hf_api_key
        # Using a specialized FinBERT model hosted on Hugging Face
        self.api_url = "https://api-inference.huggingface.co/models/ProsusAI/finbert"

    def analyze_news(self, ticker: str, recent_news: list[str]) -> dict:
        """
        Analyze recent news headlines using FinBERT.
        If no API key is provided or API fails, returns a neutral fallback.
        """
        if not recent_news:
            return {"sentiment": "NEUTRAL", "score": 0.5, "reason": "No recent news found."}

        if not self.api_key:
            logger.warning("No Hugging Face API key provided. Using simulated neutral sentiment.")
            return {"sentiment": "NEUTRAL", "score": 0.5, "reason": "API Key missing. Simulated neutral sentiment."}
            
        headers = {"Authorization": f"Bearer {self.api_key}"}
        
        try:
            # We will query the first headline as an example
            payload = {"inputs": recent_news[0]}
            response = requests.post(self.api_url, headers=headers, json=payload, timeout=5)
            
            if response.status_code == 200:
                result = response.json()
                # Example FinBERT output: [[{'label': 'positive', 'score': 0.8}, ...]]
                labels = result[0]
                best_label = max(labels, key=lambda x: x['score'])
                
                return {
                    "sentiment": best_label['label'].upper(), 
                    "score": round(best_label['score'], 2),
                    "reason": f"Analyzed headline: '{recent_news[0]}'"
                }
            else:
                logger.error(f"HF API Error {response.status_code}: {response.text}")
                return {"sentiment": "NEUTRAL", "score": 0.5, "reason": "API execution failed. Fallback to neutral."}

        except Exception as e:
            logger.error(f"Sentiment analysis failed: {str(e)}")
            return {"sentiment": "NEUTRAL", "score": 0.5, "reason": "Network error. Fallback to neutral."}


class MetaDecisionEngine:
    @staticmethod
    def generate_final_decision(quant_data: dict, sentiment_data: dict) -> dict:
        """
        Synthesizes technical and fundamental data to output a final trade execution signal.
        """
        q_sig = quant_data.get("quant_signal", "HOLD")
        q_conf = quant_data.get("quant_confidence", 50.0)
        
        s_sig = sentiment_data.get("sentiment", "NEUTRAL")
        s_conf = sentiment_data.get("score", 0.5)

        # Simple weighted logic for the Meta-Engine
        final_signal = "HOLD"
        reasoning = []
        
        reasoning.append(f"Quant Agent suggests {q_sig} due to RSI {quant_data.get('rsi_14')} and MACD alignment.")
        reasoning.append(f"Sentiment Agent views current news as {s_sig} (Score: {s_conf}).")

        # Consensus algorithm
        if q_sig == "BUY" and s_sig in ["POSITIVE", "NEUTRAL"]:
            final_signal = "BUY"
            reasoning.append("Consensus Reached: Technicals indicate oversold conditions and sentiment is not negative. Executing BUY.")
        elif q_sig == "SELL" and s_sig in ["NEGATIVE", "NEUTRAL"]:
            final_signal = "SELL"
            reasoning.append("Consensus Reached: Technicals indicate overbought conditions and sentiment is not positive. Executing SELL.")
        elif q_sig == "BUY" and s_sig == "NEGATIVE":
            final_signal = "HOLD"
            reasoning.append("Conflict: Technicals suggest BUY but Sentiment is NEGATIVE. Risk parameters dictate HOLD.")
        elif q_sig == "SELL" and s_sig == "POSITIVE":
            final_signal = "HOLD"
            reasoning.append("Conflict: Technicals suggest SELL but Sentiment is POSITIVE. Risk parameters dictate HOLD.")
        else:
            final_signal = "HOLD"
            reasoning.append("Conditions are stable. Maintaining current position.")

        return {
            "final_decision": final_signal,
            "confidence": q_conf, # Can be a blended formula
            "reasoning": " ".join(reasoning),
            "quant_metrics": quant_data,
            "sentiment_metrics": sentiment_data
        }
