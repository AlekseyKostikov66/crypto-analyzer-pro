export interface ForecastRecord {
  id: string;
  date: string; // Дата создания записи
  coinName: string;
  coinSymbol: string;
  period: number;
  currentPrice: number;
  forecastPrice: number;
  changePercent: number;
  confidence: number;
  rsi: number;
  sma: number;
  techSignal: string;
  fundScore: number;
  fundVerdict: string;
  overallRating: string;
}

const STORAGE_KEY = 'crypto_forecast_history';

// Получение всей истории прогнозов
export function getForecastHistory(): ForecastRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error loading forecast history:', error);
    return [];
  }
}

// Добавление нового прогноза в историю
export function addForecastToHistory(record: Omit<ForecastRecord, 'id' | 'date'>): ForecastRecord {
  const history = getForecastHistory();
  
  const newRecord: ForecastRecord = {
    ...record,
    id: Date.now().toString(),
    date: new Date().toLocaleString('ru-RU')
  };
  
  history.unshift(newRecord); // Добавляем в начало
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  
  return newRecord;
}

// Удаление записи из истории
export function removeForecastFromHistory(id: string): void {
  const history = getForecastHistory();
  const filtered = history.filter(record => record.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

// Очистка всей истории
export function clearForecastHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// Экспорт истории в текстовый файл
export function exportToTextFile(): void {
  const history = getForecastHistory();
  
  if (history.length === 0) {
    alert('История прогнозов пуста');
    return;
  }
  
  let content = '═══════════════════════════════════════════════════════════\n';
  content += '                    ЖУРНАЛ ПРОГНОЗОВ КРИПТОВАЛЮТ\n';
  content += '═══════════════════════════════════════════════════════════\n\n';
  content += `Дата экспорта: ${new Date().toLocaleString('ru-RU')}\n`;
  content += `Всего записей: ${history.length}\n\n`;
  
  history.forEach((record, index) => {
    content += '───────────────────────────────────────────────────────────\n';
    content += `ПРОГНОЗ #${index + 1}\n`;
    content += '───────────────────────────────────────────────────────────\n';
    content += `Дата создания: ${record.date}\n`;
    content += `Криптовалюта: ${record.coinName} (${record.coinSymbol})\n`;
    content += `Период прогноза: ${record.period} дней\n\n`;
    
    content += '📊 ЦЕНЫ:\n';
    content += `  Текущая цена: $${record.currentPrice.toLocaleString()}\n`;
    content += `  Ожидаемая цена: $${record.forecastPrice.toLocaleString()}\n`;
    content += `  Изменение: ${record.changePercent > 0 ? '+' : ''}${record.changePercent.toFixed(2)}%\n\n`;
    
    content += '📈 ТЕХНИЧЕСКИЙ АНАЛИЗ:\n';
    content += `  RSI (14): ${record.rsi}\n`;
    content += `  SMA (20): $${record.sma.toLocaleString()}\n`;
    content += `  Сигнал: ${record.techSignal}\n\n`;
    
    content += '💰 ФУНДАМЕНТАЛЬНЫЙ АНАЛИЗ:\n';
    content += `  Скор здоровья: ${record.fundScore}/100\n`;
    content += `  Вердикт: ${record.fundVerdict}\n\n`;
    
    content += '🎯 ОБЩАЯ РЕКОМЕНДАЦИЯ:\n';
    content += `  ${record.overallRating === 'BUY' ? 'ПОКУПАТЬ' : record.overallRating === 'SELL' ? 'ПРОДАВАТЬ' : 'ДЕРЖАТЬ'}\n`;
    content += `  Уверенность прогноза: ${record.confidence}%\n\n`;
  });
  
  content += '═══════════════════════════════════════════════════════════\n';
  content += 'Создано с помощью CryptoAnalyzer Pro\n';
  content += '═══════════════════════════════════════════════════════════\n';
  
  // Создаем Blob и скачиваем файл
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `crypto_forecasts_${new Date().toISOString().split('T')[0]}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}