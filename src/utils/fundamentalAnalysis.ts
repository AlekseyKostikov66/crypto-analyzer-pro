export interface FundamentalData {
  marketCap: number;
  volume24h: number;
  circulatingSupply: number;
  priceChange24h: number;
}

export function calculateFundamentalScore(data: FundamentalData): { score: number; verdict: string } {
  let score = 50; // Базовый скор

  // Оценка ликвидности (объем к капитализации)
  const volToMcRatio = data.volume24h / data.marketCap;
  if (volToMcRatio > 0.1) score += 20;
  else if (volToMcRatio > 0.05) score += 10;
  else score -= 10;

  // Оценка волатильности за 24ч
  if (Math.abs(data.priceChange24h) < 5) score += 15; // Стабильность
  else if (data.priceChange24h > 10) score += 10; // Сильный рост
  else score -= 5;

  let verdict = "Нейтрально";
  if (score >= 80) verdict = "Отличные фундаментальные показатели";
  else if (score >= 60) verdict = "Хорошие показатели";
  else if (score <= 40) verdict = "Высокие риски / Низкая ликвидность";

  return { score: Math.min(100, Math.max(0, score)), verdict };
}