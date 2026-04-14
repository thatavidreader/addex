from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import logging
from agents import QuantitativeAgent, SentimentAgent, MetaDecisionEngine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AD-DEX Intelligence Layer API")

# Allow frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalysisRequest(BaseModel):
    ticker: str
    hf_api_key: str = None  # Optional API key from frontend

@app.get("/")
def read_root():
    return {"message": "AD-DEX Intelligence Layer Running"}

@app.post("/analyze")
def analyze_asset(request: AnalysisRequest):
    try:
        # 1. Initialize Agents
        quant_agent = QuantitativeAgent(ticker=request.ticker, period="6mo", interval="1d")
        sentiment_agent = SentimentAgent(hf_api_key=request.hf_api_key)

        # 2. Quantitative Analysis
        df = quant_agent.fetch_data()
        if df.empty:
            raise HTTPException(status_code=404, detail="Ticker data not found.")
        quant_metrics = quant_agent.compute_indicators(df)
        if "error" in quant_metrics:
            raise HTTPException(status_code=400, detail=quant_metrics["error"])

        # 3. Sentiment Analysis
        # In a real app, we'd scrape actual current news for the ticker. 
        # Here we mock a headline for demonstration purposes.
        mock_news = [f"{request.ticker} announces major structural changes and new strategic partnerships, causing market excitement."]
        sentiment_metrics = sentiment_agent.analyze_news(request.ticker, mock_news)

        # 4. Meta-Decision Engine Consolidation
        final_report = MetaDecisionEngine.generate_final_decision(
            quant_data=quant_metrics,
            sentiment_data=sentiment_metrics
        )

        return {
            "status": "success",
            "asset": request.ticker,
            "report": final_report
        }

    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
