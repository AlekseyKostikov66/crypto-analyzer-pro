import { PricePoint } from './api';

export interface ForecastPoint {
  date: string;
  price: number;
  isForecast: boolean;
}

function linearRegression(prices: number[]): { slope: number; intercept: number } {
  const n = prices.length;
  const xValues = Array.from({ length: n }, (_, i) => i);
  const sumX = xValues.reduce((a, b) => a + b, 0);
  const sumY = prices.reduce((a, b) => a + b, 0);
  const sumXY = xValues.reduce((sum, x, i) => sum + x * prices[i], 0);
  const sumXX = xValues.reduce((sum, x) => sum + x * x, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

export function generateForecast(historicalData: PricePoint[], forecastDays: number): ForecastPoint[] {
  if (historicalData.length === 0) return [];
  const prices = historicalData.map(p => p.price);
  const { slope } = linearRegression(prices);
  const lastTimestamp = historicalData[historicalData.length - 1].timestamp;
  const lastPrice = prices[prices.length - 1];
  
  const forecast: ForecastPoint[] = [];
  const historyToShow = historicalData.slice(-10);
  
  historyToShow.forEach(point => {
    forecast.push({ date: point.date, price: point.price, isForecast: false });
  });
  
  for (let i = 1; i <= forecastDays; i++) {
    const futureTimestamp = lastTimestamp + i * 24 * 60 * 60 * 1000;
    const futureDate = new Date(futureTimestamp).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
    const predictedPrice = lastPrice + slope * i;
    const noise = (Math.random() - 0.5) * lastPrice * 0.02; 
    forecast.push({ date: futureDate, price: Math.max(0, predictedPrice + noise), isForecast: true });
  }
  return forecast;
}

export function calculateForecastConfidence(prices: number[]): number {
  if (prices.length < 7) return 30;
  const recentPrices = prices.slice(-7);
  const returns = [];
  for (let i = 1; i < recentPrices.length; i++) {
    returns.push((recentPrices[i] - recentPrices[i - 1]) / recentPrices[i - 1] * 100);
  }
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
  const volatility = Math.sqrt(variance);
  
  if (volatility < 2) return 75;
  if (volatility < 5) return 60;
  if (volatility < 10) return 45;
  return 30;
}