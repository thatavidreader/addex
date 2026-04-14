"use client";

import { useState, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Activity, TrendingUp, TrendingDown, AlignLeft, BarChart2 } from 'lucide-react';

// Generates fake chart data to simulate a live stock movement
const generateChartData = () => {
  // Realistic starting price for State Bank of India (SBIN)
  let basePrice = 762.50; 
  return Array.from({ length: 60 }).map((_, i) => {
    // Realistic micro-volatility for an ~800 INR stock
    basePrice = basePrice + (Math.random() - 0.48) * 1.8; 
    return {
      time: `10:${i.toString().padStart(2, '0')}`,
      price: Number(basePrice.toFixed(2)),
      volume: Math.floor(Math.random() * 5000) + 1000
    }
  });
};

export default function Dashboard() {
  const [ticker, setTicker] = useState("SBIN.NS");
  const [timeframe, setTimeframe] = useState("1H");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  
  // Memoize it so it doesn't jump around on re-renders, unless analyzed
  const chartData = useMemo(() => generateChartData(), [analysis]);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    // Simulate backend delay to mimic AI thinking
    setTimeout(() => {
      setAnalysis({
        final_decision: "BUY",
        confidence: 82.5,
        reasoning: "Consensus Reached: Technicals indicate oversold conditions and sentiment is not negative. Executing BUY.",
        quant_metrics: {
          current_price: chartData[chartData.length - 1].price,
          rsi_14: 28.4,
          macd_signal: -12.5,
          quant_signal: "BUY"
        },
        sentiment_metrics: {
          sentiment: "POSITIVE",
          score: 88.0,
          reason: "Analyzed headline: 'State Bank of India (SBIN) announces major structural changes and new strategic partnerships, causing market excitement.'"
        }
      });
      setIsAnalyzing(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0e14] text-gray-200">
      
      {/* Top Navbar */}
      <nav className="border-b border-gray-800 bg-[#12161f] px-6 py-3 flex justify-between items-center z-10">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Activity className="text-primary h-6 w-6" />
            <span className="text-gradient">AD-DEX</span>
          </h1>
          <div className="hidden md:flex gap-4 text-sm font-medium text-gray-400">
             <span className="hover:text-white cursor-pointer transition-colors">Trade</span>
             <span className="text-white border-b-2 border-primary pb-1 cursor-pointer">Intelligence</span>
             <span className="hover:text-white cursor-pointer transition-colors">Portfolio</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="bg-[#1e2330] rounded flex items-center p-1">
             <input 
                type="text" 
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                className="bg-transparent border-none text-white text-sm w-32 px-3 focus:outline-none uppercase font-mono"
                placeholder="TICKER"
             />
             <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className={`text-sm px-4 py-1.5 rounded font-bold transition-all border ${
                  isAnalyzing ? 'bg-gray-700 text-gray-400 border-gray-600' : 'bg-primary/90 text-white border-purple-400/80 hover:bg-primary shadow-[0_0_10px_rgba(139,92,246,0.4)]'
                }`}
             >
                {isAnalyzing ? "Processing.." : "Analyse"}
             </button>
          </div>
          <button className="text-sm border border-gray-600 hover:border-gray-400 px-4 py-1.5 rounded bg-[#1e2330] transition-colors">
            Connect Wallet
          </button>
        </div>
      </nav>

      {/* Main Trading Area */}
      <main className="flex-1 flex flex-col lg:flex-row">
        
        {/* Left/Main Column: Chart Area */}
        <div className="flex-1 flex flex-col border-r border-gray-800">
           {/* Chart Header details */}
           <div className="px-6 py-4 flex items-end justify-between border-b border-gray-800/50 bg-[#0e121a]">
              <div className="flex flex-col">
                 <h2 className="text-2xl font-bold text-white tracking-wider">{ticker}</h2>
                 <span className="text-xs text-gray-500 mt-1 uppercase">Polygon (Layer-2) Synthetic Asset</span>
                 
                 {/* Timeframe Selector */}
                 <div className="flex gap-1 mt-3">
                    {['1m', '5m', '15m', '1H', '1D', '1W'].map(tf => (
                      <button 
                        key={tf} 
                        onClick={() => setTimeframe(tf)}
                        className={`text-xs px-2 py-1 rounded transition-colors font-medium border ${
                          timeframe === tf 
                            ? 'bg-gray-800 text-gray-200 border-gray-700' 
                            : 'text-gray-500 border-transparent hover:bg-[#161b22] hover:text-gray-300'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                 </div>
              </div>
              <div className="flex flex-col items-end">
                 <span className="text-3xl font-mono text-emerald-400 tracking-tight">
                    {chartData[chartData.length - 1].price.toFixed(2)}
                 </span>
                 <span className="text-sm text-emerald-500 font-medium flex items-center gap-1 mt-1">
                    <TrendingUp className="h-4 w-4" /> 
                    +{Math.abs(chartData[chartData.length - 1].price - chartData[0].price).toFixed(2)} 
                    (+{((Math.abs(chartData[chartData.length - 1].price - chartData[0].price) / chartData[0].price) * 100).toFixed(2)}%)
                 </span>
              </div>
           </div>

           {/* The Chart */}
           <div className="flex-1 min-h-[500px] w-full p-4 relative bg-[#0b0e14]">
             {isAnalyzing && (
               <div className="absolute inset-0 z-10 bg-black/40 backdrop-blur-[2px] flex items-center justify-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-primary font-medium tracking-widest text-sm animate-pulse">META-ENGINE SCANNING...</span>
                  </div>
               </div>
             )}
             
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  
                  <XAxis 
                    dataKey="time" 
                    stroke="#4b5563" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    dy={10} 
                  />
                  
                  <YAxis 
                    domain={['auto', 'auto']} 
                    stroke="#4b5563" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    orientation="right" 
                    tickFormatter={(val) => `₹${val}`}
                    dx={10}
                  />
                  
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e2330', border: '1px solid #374151', borderRadius: '8px' }}
                    itemStyle={{ color: '#8b5cf6' }}
                  />
                  
                  <Area 
                    type="monotone" 
                    dataKey="price" 
                    stroke="#8b5cf6" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorPrice)" 
                  />
               </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Right Column: AI Analysis Panel */}
        <div className="w-full lg:w-[400px] flex flex-col bg-[#0e121a] overflow-y-auto">
          <div className="p-4 border-b border-gray-800 bg-[#12161f]">
             <h3 className="font-semibold text-white flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-gray-400" />
                Intelligence & Execution
             </h3>
          </div>

          {!analysis ? (
             <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-gray-500 opacity-60">
                 <AlignLeft className="w-12 h-12 mb-4 text-gray-600" />
                 <p className="text-sm">Initiate the Agentic system to generate full institutional analysis & signals.</p>
             </div>
          ) : (
             <div className="p-6 flex flex-col gap-8 animate-in slide-in-from-right-4 duration-500">
                
                {/* Meta-Engine Verdict */}
                <div className="flex flex-col border border-gray-800 rounded-xl overflow-hidden bg-[#161b22]">
                   <div className="p-3 bg-gray-900/50 text-xs tracking-wider text-gray-400 uppercase font-semibold flex justify-between">
                     Meta-Decision Engine
                     <span className="text-emerald-500 animate-pulse">● LIVE</span>
                   </div>
                   <div className="p-5 flex flex-col items-center justify-center border-b border-gray-800/50">
                      <span className={`text-4xl font-black tracking-tight ${
                        analysis.final_decision === 'BUY' ? 'text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.3)]' :
                        analysis.final_decision === 'SELL' ? 'text-rose-400' : 'text-gray-300'
                      }`}>
                         {analysis.final_decision}
                      </span>
                      <span className="text-sm font-medium mt-1 text-gray-400">
                        {analysis.confidence}% Confidence Rating
                      </span>
                   </div>
                   <div className="p-4 bg-gray-900/30 text-sm leading-relaxed text-gray-300 border-l-2 border-primary">
                     {analysis.reasoning}
                   </div>
                </div>

                {/* Sub-Agents */}
                <div className="space-y-6">
                   {/* Quant Agent */}
                   <div>
                     <h4 className="text-xs font-bold tracking-widest text-[#a78bfa] mb-3 uppercase flex items-center gap-2">
                        <TrendingDown className="h-3 w-3" /> Technical/Quant Agent
                     </h4>
                     <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[#161b22] px-4 py-3 rounded border border-gray-800">
                           <div className="text-[10px] uppercase text-gray-500 mb-1">RSI (14 Period)</div>
                           <div className="text-lg font-mono text-emerald-400">{analysis.quant_metrics.rsi_14}</div>
                        </div>
                        <div className="bg-[#161b22] px-4 py-3 rounded border border-gray-800">
                           <div className="text-[10px] uppercase text-gray-500 mb-1">MACD Signal</div>
                           <div className="text-lg font-mono text-gray-300">{analysis.quant_metrics.macd_signal}</div>
                        </div>
                     </div>
                   </div>

                   {/* Sentiment Agent */}
                   <div>
                     <h4 className="text-xs font-bold tracking-widest text-blue-400 mb-3 uppercase flex items-center gap-2">
                        <AlignLeft className="h-3 w-3" /> Fundament/LLM Agent
                     </h4>
                     <div className="bg-[#161b22] p-4 rounded border border-gray-800">
                         <div className="flex justify-between items-center mb-3">
                            <span className="text-xs text-gray-400">FinBERT Output</span>
                            <span className="text-xs font-bold bg-emerald-900/40 text-emerald-400 px-2 py-1 rounded">Score: {analysis.sentiment_metrics.score}</span>
                         </div>
                         <p className="text-xs text-gray-300 italic leading-relaxed border-l-2 border-gray-600 pl-3">
                           "{analysis.sentiment_metrics.reason}"
                         </p>
                     </div>
                   </div>

                </div>

             </div>
          )}
        </div>

      </main>
    </div>
  );
}
