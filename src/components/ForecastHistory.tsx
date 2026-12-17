import { useState, useEffect } from 'react';
import { Trash2, Download, History, X } from 'lucide-react';
import { 
  getForecastHistory, 
  removeForecastFromHistory, 
  clearForecastHistory, 
  exportToTextFile,
  ForecastRecord 
} from '../utils/storage';

interface ForecastHistoryProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ForecastHistory({ isOpen, onClose }: ForecastHistoryProps) {
  const [history, setHistory] = useState<ForecastRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      setHistory(getForecastHistory());
    }
  }, [isOpen]);

  const handleDelete = (id: string) => {
    if (confirm('Удалить эту запись?')) {
      removeForecastFromHistory(id);
      setHistory(getForecastHistory());
    }
  };

  const handleClearAll = () => {
    if (confirm('Удалить всю историю прогнозов?')) {
      clearForecastHistory();
      setHistory([]);
    }
  };

  const handleExport = () => {
    exportToTextFile();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-dark-800 border border-dark-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Заголовок */}
        <div className="flex items-center justify-between p-6 border-b border-dark-700">
          <div className="flex items-center gap-3">
            <History className="w-6 h-6 text-accent-blue" />
            <h2 className="text-2xl font-bold text-white">История прогнозов</h2>
            <span className="text-gray-400 text-sm">({history.length} записей)</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Кнопки управления */}
        <div className="flex gap-3 p-6 border-b border-dark-700">
          <button
            onClick={handleExport}
            disabled={history.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-accent-blue hover:bg-blue-600 disabled:bg-dark-700 disabled:text-gray-500 text-white rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Экспорт в файл
          </button>
          <button
            onClick={handleClearAll}
            disabled={history.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-accent-red hover:bg-red-600 disabled:bg-dark-700 disabled:text-gray-500 text-white rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Очистить всё
          </button>
        </div>

        {/* Список записей */}
        <div className="flex-1 overflow-y-auto p-6">
          {history.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <History className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl">История прогнозов пуста</p>
              <p className="text-sm mt-2">Сохраните прогноз, чтобы он появился здесь</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((record) => (
                <div
                  key={record.id}
                  className="bg-dark-900 border border-dark-700 rounded-xl p-4 hover:border-accent-blue/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg font-bold text-white">
                          {record.coinName}
                        </span>
                        <span className="text-gray-400 text-sm uppercase">
                          {record.coinSymbol}
                        </span>
                      </div>
                      <div className="text-gray-500 text-sm">{record.date}</div>
                    </div>
                    <button
                      onClick={() => handleDelete(record.id)}
                      className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-gray-400 hover:text-accent-red" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-gray-400 mb-1">Период</div>
                      <div className="text-white font-semibold">{record.period} дней</div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">Текущая цена</div>
                      <div className="text-white font-semibold">
                        ${record.currentPrice.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">Прогноз</div>
                      <div className="text-white font-semibold">
                        ${record.forecastPrice.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">Изменение</div>
                      <div className={`font-semibold ${
                        record.changePercent > 0 ? 'text-accent-green' : 'text-accent-red'
                      }`}>
                        {record.changePercent > 0 ? '+' : ''}{record.changePercent.toFixed(2)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">RSI</div>
                      <div className="text-white font-semibold">{record.rsi}</div>
                    </div>
                    <div>
                      <div className="text-gray-400 mb-1">Уверенность</div>
                      <div className={`font-semibold ${
                        record.confidence >= 60 ? 'text-accent-green' : 
                        record.confidence >= 40 ? 'text-yellow-400' : 'text-accent-red'
                      }`}>
                        {record.confidence}%
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-gray-400 mb-1">Рекомендация</div>
                      <div className={`font-semibold ${
                        record.overallRating === 'BUY' ? 'text-accent-green' :
                        record.overallRating === 'SELL' ? 'text-accent-red' : 'text-yellow-400'
                      }`}>
                        {record.overallRating === 'BUY' ? 'ПОКУПАТЬ' : 
                         record.overallRating === 'SELL' ? 'ПРОДАВАТЬ' : 'ДЕРЖАТЬ'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}