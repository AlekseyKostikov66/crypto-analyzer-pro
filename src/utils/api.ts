export interface Coin {
  id: string;
  name: string;
  symbol: string;
  image?: string;
}

export interface PricePoint {
  date: string;
  timestamp: number;
  price: number;
}

const BASE_URL = 'https://api.coingecko.com/api/v3';

export async function getTopCoins(): Promise<Coin[]> {
  try {
    const response = await fetch(`${BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false`);
    if (!response.ok) throw new Error('Failed to fetch top coins');
    const data = await response.json();
    return data.map((c: any) => ({
      id: c.id,
      name: c.name,
      symbol: c.symbol.toUpperCase(),
      image: c.image
    }));
  } catch (error) {
    console.error('Top coins error:', error);
    return [];
  }
}

export async function searchCoins(query: string): Promise<Coin[]> {
  if (!query) return [];
  try {
    const response = await fetch(`${BASE_URL}/search?query=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error('Search failed');
    const data = await response.json();
    return data.coins?.slice(0, 10).map((c: any) => ({
      id: c.id,
      name: c.name,
      symbol: c.symbol.toUpperCase()
    })) || [];
  } catch (error) {
    console.error('Search error:', error);
    return [];
  }
}

export async function getCoinData(coinId: string, days: number = 30) {
  try {
    const [marketRes, chartRes] = await Promise.all([
      fetch(`${BASE_URL}/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`),
      fetch(`${BASE_URL}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}&interval=daily`)
    ]);
    
    if (!marketRes.ok || !chartRes.ok) throw new Error('API request failed');
    
    const marketData = await marketRes.json();
    const chartData = await chartRes.json();

    return {
      info: marketData,
      prices: chartData.prices.map((p: [number, number]) => ({
        date: new Date(p[0]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
        timestamp: p[0],
        price: p[1]
      }))
    };
  } catch (error) {
    console.error('Fetch error:', error);
    return null;
  }
}