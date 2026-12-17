export interface PricePoint {
  date: string;
  price: number;
}

export interface MovingAveragePoint {
  date: string;
  value: number | null;
}

export function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = prices.length - period; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

export function calculateSMA(prices: number[], period: number = 20): number {
  if (prices.length < period) return prices[prices.length - 1];
  const slice = prices.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

export function calculateSMASeries(pricePoints: PricePoint[], period: number = 20): MovingAveragePoint[] {
  return pricePoints.map((point, index) => {
    if (index < period - 1) return { date: point.date, value: null };
    const slice = pricePoints.slice(index - period + 1, index + 1);
    const avg = slice.reduce((sum, p) => sum + p.price, 0) / period;
    return { date: point.date, value: avg };
  });
}

export function calculateEMASeries(pricePoints: PricePoint[], period: number = 12): MovingAveragePoint[] {
  if (pricePoints.length === 0) return [];
  const multiplier = 2 / (period + 1);
  const result: MovingAveragePoint[] = [];
  
  if (pricePoints.length < period) {
    return pricePoints.map(p => ({ date: p.date, value: p.price }));
  }
  
  const initialSlice = pricePoints.slice(0, period);
  let ema = initialSlice.reduce((sum, p) => sum + p.price, 0) / period;
  
  for (let i = 0; i < period - 1; i++) {
    result.push({ date: pricePoints[i].date, value: null });
  }
  result.push({ date: pricePoints[period - 1].date, value: ema });
  
  for (let i = period; i < pricePoints.length; i++) {
    ema = (pricePoints[i].price - ema) * multiplier + ema;
    result.push({ date: pricePoints[i].date, value: ema });
  }
  return result;
}

export function getTechnicalSignal(rsi: number, currentPrice: number, sma: number): string {
  if (rsi < 30 && currentPrice < sma) return "Сильная покупка (Перепроданность)";
  if (rsi > 70 && currentPrice > sma) return "Сильная продажа (Перекупленность)";
  if (currentPrice > sma) return "Умеренная покупка (Тренд вверх)";
  return "Умеренная продажа (Тренд вниз)";
}