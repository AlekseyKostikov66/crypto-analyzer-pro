import { calculateRSI, calculateSMA, getTechnicalSignal } from './technicalAnalysis';

export interface FundamentalData {
  marketCap: number;
  volume24h: number;
  circulatingSupply: number;
  priceChange24h: number;
}

export interface AnalysisResult {
  rsi: number;
  sma: number;
  techSignal: string;
  fundScore: number;
  fundVerdict: string;
  overallRating: 'BUY' | 'HOLD' | 'SELL';
}

function calculateFundamentalScore(data: FundamentalData): { score: number; verdict: string } {
  let score = 50;
  const volToMcRatio = data.volume24h / data.marketCap;
  if (volToMcRatio > 0.1) score += 20;
  else if (volToMcRatio > 0.05) score += 10;
  else score -= 10;

  if (Math.abs(data.priceChange24h) < 5) score += 15;
  else if (data.priceChange24h > 10) score += 10;
  else score -= 5;

  let verdict = "Нейтрально";
  if (score >= 80) verdict = "Отличные фундаментальные показатели";
  else if (score >= 60) verdict = "Хорошие показатели";
  else if (score <= 40) verdict = "Высокие риски / Низкая ликвидность";

  return { score: Math.min(100, Math.max(0, score)), verdict };
}

export function runAnalysis(prices: number[], currentPrice: number, fundData: FundamentalData): AnalysisResult {
  const rsi = calculateRSI(prices);
  const sma = calculateSMA(prices);
  const techSignal = getTechnicalSignal(rsi, currentPrice, sma);
  const { score: fundScore, verdict: fundVerdict } = calculateFundamentalScore(fundData);

  let overallRating: 'BUY' | 'HOLD' | 'SELL' = 'HOLD';
  if (rsi < 40 && fundScore > 60) overallRating = 'BUY';
  else if (rsi > 70 || fundScore < 40) overallRating = 'SELL';

  return {
    rsi: Number(rsi.toFixed(2)),
    sma: Number(sma.toFixed(2)),
    techSignal,
    fundScore,
    fundVerdict,
    overallRating
  };
}