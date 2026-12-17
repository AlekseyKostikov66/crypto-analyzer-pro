import { useState, useEffect } from 'react';
import { Search, TrendingUp, Activity, DollarSign, AlertCircle, Calendar, ChevronDown, History, Save } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Legend } from 'recharts';
import { getTopCoins, searchCoins, getCoinData, Coin, PricePoint } from './utils/api';
import { runAnalysis, AnalysisResult } from './utils/analysisEngine';
import { generateForecast, calculateForecastConfidence, ForecastPoint } from './utils/forecast';
import { calculateSMASeries, calculateEMASeries } from './utils/technicalAnalysis';
import { addForecastToHistory } from './utils/storage';
import { ForecastHistory } from './components/ForecastHistory';

interface ChartDataPoint {
  date: string;
  price?: number;
  forecast?: number;
  sma20?: number | null;
  ema12?: number | null;
  isForecast: boolean;
}

function App() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [filteredCoins, setFilteredCoins] = useState<Coin[]>([]);
  const [selectedCoin, setSelectedCoin] = useState<Coin | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<30 | 90 | 180>(30);
  const [coinData, setCoinData] = useState<any>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [confidence, setConfidence] = useState(0);
  
  const [showSMA, setShowSMA] = useState(true);
  const [showEMA, setShowEMA] = useState(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  useEffect(() => {
    getTopCoins().then(data => {
      setCoins(data);
      setFilteredCoins(data);
    });
  }, []);

  useEffect(() => {
    if (searchQuery.length > 0) {
      const filtered = coins.filter(coin => 
        coin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        coin.symbol.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredCoins(filtered);
    } else {
      setFilteredCoins(coins);
    }
  }, [searchQuery, coins]);

  const buildChartData = (historicalPrices: PricePoint[], forecast: ForecastPoint[]): ChartDataPoint[] => {
    const smaSeries = calculateSMASeries(historicalPrices, 20);
    const emaSeries = calculateEMASeries(historicalPrices, 12);
    const data: ChartDataPoint[] = [];
    
    historicalPrices.forEach((point, index) => {
      data.push({
        date: point.date,
        price: point.price,
        sma20: smaSeries[index]?.value,
        ema12: emaSeries[index]?.value,
        isForecast: false
      });
    });
    
    forecast.forEach((point) => {
      if (point.isForecast) {
        data.push({ date: point.date, forecast: point.price, isForecast: true });
      }
    });
    return data;
  };

  const handleSelectCoin = async (coin: Coin) => {
    setSelectedCoin(coin);
    setIsDropdownOpen(false);
    setSearchQuery('');
    setLoading(true);
    
    const data = await getCoinData(coin.id, selectedPeriod);
    if (data) {
      setCoinData(data);
      const prices = data.prices.map((p: PricePoint) => p.price);
      const currentPrice = prices[prices.length - 1];
      
      const fundData = {
        marketCap: data.info.market_data.market_cap.usd,
        volume24h: data.info.market_data.total_volume.usd,
        circulatingSupply: data.info.market_data.circulating_supply,
        priceChange24h: data.info.market_data.price_change_percentage_24h
      };

      setAnalysis(runAnalysis(prices, currentPrice, fundData));
      setChartData(buildChartData(data.prices, generateForecast(data.prices, selectedPeriod)));
      setConfidence(calculateForecastConfidence(prices));
    }
    setLoading(false);
  };

  const handlePeriodChange = async (period: 30 | 90 | 180) => {
    setSelectedPeriod(period);
    if (selectedCoin) {
      setLoading(true);
      const data = await getCoinData(selectedCoin.id, period);
      if (data) {
        setCoinData(data);
        const prices = data.prices.map((p: PricePoint) => p.price);
        const currentPrice = prices[prices.length - 1];
        
        const fundData = {
          marketCap: data.info.market_data.market_cap.usd,
          volume24h: data.info.market_data.total_volume.usd,
          circulatingSupply: data.info.market_data.circulating_supply,
          priceChange24h: data.info.market_data.price_change_percentage_24h
        };

        setAnalysis(runAnalysis(prices, currentPrice, fundData));
        setChartData(buildChartData(data.prices, generateForecast(data.prices, period)));
        setConfidence(calculateForecastConfidence(prices));
      }
      setLoading(false);
    }
  };

  const handleSaveForecast = () => {
    if (!selectedCoin || !coinData || !analysis || chartData.length === 0) return;
    
    const forecastData = chartData.filter(d => d.isForecast);
    const lastForecast = forecastData[forecastData.length - 1];
    if (!lastForecast?.forecast) return;
    
    const currentPrice = coinData.prices[coinData.prices.length - 1].price;
    const forecastPrice = lastForecast.forecast;
    const changePercent = ((forecastPrice / currentPrice - 1) * 100);
    
    addForecastToHistory({
      coinName: selectedCoin.name,
      coinSymbol: selectedCoin.symbol,
      period: selectedPeriod,
      currentPrice,
      forecastPrice,
      changePercent,
      confidence,
      rsi: analysis.rsi,
      sma: analysis.sma,
      techSignal: analysis.techSignal,
      fundScore: analysis.fundScore,
      fundVerdict: analysis.fundVerdict,
      overallRating: analysis.overallRating
    });
    alert('Прогноз успешно сохранен в историю!');
  };

  const getRatingColor = (rating: string) => {
    if (rating === 'BUY') return 'text-accent-green bg-accent-green/10 border-accent-green/20';
    if (rating === 'SELL') return 'text-accent-red bg-accent-red/10 border-accent-red/20';
    return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20';
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Activity className="w-8 h-8 text-accent-blue" />
          <h1 className="text-3xl font-bold bg-gradient-to-r from-accent-blue to-accent-green bg-clip-text text-transparent">
            CryptoAnalyzer Pro
          </h1>
        </div>
        <button
          onClick={() => setIsHistoryOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-dark-800 hover:bg-dark-700 border border-dark-700 rounded-xl transition-colors"
        >
          <History className="w-5 h-5 text-accent-blue" />
          <span className="text-white">История</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="relative">
          <label className="block text-sm font-medium text-gray-400 mb-2">Выберите криптовалюту</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Поиск или выбор из списка..."
              className="w-full bg-dark-800 border border-dark-700 rounded-xl py-3 pl-10 pr-10 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-blue transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsDropdownOpen(true)}
            />
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          </div>
          {isDropdownOpen && (
            <div className="absolute z-50 w-full mt-2 bg-dark-800 border border-dark-700 rounded-xl shadow-2xl max-h-80 overflow-y-auto">
              {filteredCoins.length === 0 ? (
                <div className="px-4 py-3 text-gray-500 text-center">Ничего не найдено</div>
              ) : (
                filteredCoins.map((coin) => (
                  <button
                    key={coin.id}
                    onClick={() => handleSelectCoin(coin)}
                    className="w-full text-left px-4 py-3 hover:bg-dark-700 transition-colors flex items-center gap-3 border-b border-dark-700 last:border-b-0"
                  >
                    {coin.image && <img src={coin.image} alt={coin.name} className="w-6 h-6 rounded-full" />}
                    <div>
                      <div className="font-semibold text-white">{coin.name}</div>
                      <div className="text-gray-400 text-sm uppercase">{coin.symbol}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Период анализа и прогноза</label>
          <div className="flex gap-2">
            {[30, 90, 180].map((period) => (
              <button
                key={period}
                onClick={() => handlePeriodChange(period as 30 | 90 | 180)}
                className={`flex-1 py-3 rounded-xl font-medium transition-all ${
                  selectedPeriod === period ? 'bg-accent-blue text-white' : 'bg-dark-800 text-gray-400 hover:bg-dark-700'
                }`}
              >
                {period} дней
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-blue"></div>
        </div>
      )}

      {!loading && coinData && analysis && chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="lg:col-span-2 bg-dark-800 border border-dark-700 rounded-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent-blue" />
                {selectedCoin?.name} - Динамика и прогноз ({selectedPeriod} дн.)
              </h2>
              <div className="text-2xl font-bold">
                ${coinData.prices[coinData.prices.length - 1].price.toLocaleString()}
              </div>
            </div>
            
            <div className="flex gap-4 mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={showSMA} onChange={(e) => setShowSMA(e.target.checked)} className="w-4 h-4 rounded border-dark-700 bg-dark-800 text-orange-500 focus:ring-orange-500" />
                <span className="text-sm text-gray-300">SMA(20)</span>
                <div className="w-6 h-0.5 bg-orange-500"></div>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={showEMA} onChange={(e) => setShowEMA(e.target.checked)} className="w-4 h-4 rounded border-dark-700 bg-dark-800 text-purple-500 focus:ring-purple-500" />
                <span className="text-sm text-gray-300">EMA(12)</span>
                <div className="w-6 h-0.5 bg-purple-500"></div>
              </label>
            </div>
            
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                    formatter={(value: number, name: string) => {
                      if (name === 'price') return [`Цена: $${value.toLocaleString()}`, ''];
                      if (name === 'forecast') return [`Прогноз: $${value.toLocaleString()}`, ''];
                      if (name === 'sma20') return [`SMA(20): $${value.toLocaleString()}`, ''];
                      if (name === 'ema12') return [`EMA(12): $${value.toLocaleString()}`, ''];
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <ReferenceLine x={coinData.prices[coinData.prices.length - 1].date} stroke="#64748b" strokeDasharray="3 3" label={{ value: 'Сегодня', fill: '#94a3b8', position: 'top' }} />
                  
                  <Line type="monotone" dataKey="price" stroke="#3b82f6" strokeWidth={2} dot={false} name="Цена" />
                  <Line type="monotone" dataKey="forecast" stroke="#3b82f6" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Прогноз" connectNulls={false} />
                  {showSMA && <Line type="monotone" dataKey="sma20" stroke="#f97316" strokeWidth={2} dot={false} name="SMA(20)" connectNulls={true} />}
                  {showEMA && <Line type="monotone" dataKey="ema12" stroke="#a855f7" strokeWidth={2} dot={false} name="EMA(12)" connectNulls={true} />}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-6">
            <div className={`bg-dark-800 border rounded-2xl p-6 text-center ${getRatingColor(analysis.overallRating)}`}>
              <div className="text-sm font-medium uppercase tracking-wider mb-2">Общая рекомендация</div>
              <div className="text-4xl font-bold mb-2">
                {analysis.overallRating === 'BUY' ? 'ПОКУПАТЬ' : analysis.overallRating === 'SELL' ? 'ПРОДАВАТЬ' : 'ДЕРЖАТЬ'}
              </div>
              <div className="text-sm opacity-80">На основе тех. и фунд. анализа</div>
            </div>

            <div className="bg-dark-800 border border-dark-700 rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-accent-green" /> Прогноз на {selectedPeriod} дн.
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Ожидаемая цена</span>
                  <span className="font-mono font-bold text-white">
                    ${chartData.filter(d => d.isForecast).slice(-1)[0]?.forecast?.toLocaleString() || 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Изменение</span>
                  <span className={`font-mono font-bold ${
                    (chartData.filter(d => d.isForecast).slice(-1)[0]?.forecast || 0) > coinData.prices[coinData.prices.length - 1].price ? 'text-accent-green' : 'text-accent-red'
                  }`}>
                    {(((chartData.filter(d => d.isForecast).slice(-1)[0]?.forecast || 0) / coinData.prices[coinData.prices.length - 1].price - 1) * 100).toFixed(2)}%
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Уверенность прогноза</span>
                  <span className={`font-bold ${confidence >= 60 ? 'text-accent-green' : confidence >= 40 ? 'text-yellow-400' : 'text-accent-red'}`}>
                    {confidence}%
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-dark-800 border border-dark-700 rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-accent-green" /> Технический анализ
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">RSI (14)</span>
                  <span className={`font-mono font-bold ${analysis.rsi < 30 ? 'text-accent-green' : analysis.rsi > 70 ? 'text-accent-red' : 'text-white'}`}>
                    {analysis.rsi}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">SMA (20)</span>
                  <span className="font-mono font-bold text-orange-500">${analysis.sma.toLocaleString()}</span>
                </div>
                <div className="pt-3 border-t border-dark-700">
                  <span className="text-gray-400 text-sm block mb-1">Сигнал:</span>
                  <span className="text-white font-medium">{analysis.techSignal}</span>
                </div>
              </div>
            </div>

            <div className="bg-dark-800 border border-dark-700 rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-accent-blue" /> Фундаментальные данные
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Скор здоровья</span>
                  <span className={`font-bold ${analysis.fundScore >= 60 ? 'text-accent-green' : 'text-accent-red'}`}>
                    {analysis.fundScore}/100
                  </span>
                </div>
                <div className="pt-3 border-t border-dark-700">
                  <span className="text-gray-400 text-sm block mb-1">Вердикт:</span>
                  <span className="text-white font-medium">{analysis.fundVerdict}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 flex justify-center mt-6">
            <button
              onClick={handleSaveForecast}
              className="flex items-center gap-2 px-6 py-3 bg-accent-green hover:bg-green-600 text-white font-semibold rounded-xl transition-colors shadow-lg"
            >
              <Save className="w-5 h-5" />
              Сохранить прогноз в историю
            </button>
          </div>
        </div>
      )}

      {!loading && !coinData && (
        <div className="text-center py-20 text-gray-500">
          <AlertCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-xl">Выберите криптовалюту для начала анализа</p>
        </div>
      )}

      <ForecastHistory isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />
    </div>
  );
}

export default App;