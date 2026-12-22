import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Cloud,
  CloudRain,
  CloudSun,
  Sun,
  Wind,
  CloudSnow,
  CloudLightning,
  Loader2,
  MapPin,
  CloudFog,
  CloudDrizzle,
  Droplets,
  Eye,
  Thermometer,
  ArrowDown,
  ArrowUp,
  X,
  RefreshCw,
  Search,
  LocateFixed,
} from 'lucide-react';
import {
  ResolvedLocation,
  LocationSearchResult,
  fetchWithTimeout,
  resolveWeatherLocation,
  searchLocations,
  setCustomLocation,
  clearCachedAutoLocation,
} from '../lib/weatherLocation';

const log = (...args: unknown[]) => console.log('[Weather]', ...args);
const logErr = (...args: unknown[]) => console.error('[Weather]', ...args);

interface WeatherData {
  temp: number;
  feelsLike: number;
  condition: string;
  conditionCode: number;
  location: string;
  locationSource: ResolvedLocation['source'];
  humidity: number;
  wind: number;
  visibility: number;
  pressure: number;
  uvIndex: number;
  tempMin: number;
  tempMax: number;
  forecast: ForecastDay[];
  hourly: HourlyData[];
  lat: number;
  lon: number;
}

interface ForecastDay {
  date: string;
  weekday: string;
  tempMin: number;
  tempMax: number;
  conditionCode: number;
  condition: string;
}

interface HourlyData {
  time: string;
  temp: number;
  conditionCode: number;
}

interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    surface_pressure?: number;
    visibility?: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
  };
}

const WMO_CODES: Record<number, string> = {
  0: '晴', 1: '大部晴朗', 2: '多云', 3: '阴天',
  45: '雾', 48: '冻雾',
  51: '小毛毛雨', 53: '毛毛雨', 55: '大毛毛雨',
  61: '小雨', 63: '中雨', 65: '大雨',
  66: '冻雨', 67: '大冻雨',
  71: '小雪', 73: '中雪', 75: '大雪', 77: '雪粒',
  80: '小阵雨', 81: '中阵雨', 82: '大阵雨',
  85: '小阵雪', 86: '大阵雪',
  95: '雷暴', 96: '雷暴伴小冰雹', 99: '雷暴伴大冰雹',
};

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const fetchWeather = async (loc: ResolvedLocation): Promise<WeatherData> => {
  log('获取天气数据:', loc.lat, loc.lon, loc.displayName, loc.source);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=7`;

  const res = await fetchWithTimeout(url, {}, 8000);
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const data = (await res.json()) as OpenMeteoForecastResponse;

  const c = data.current;
  if (!c) throw new Error('无当前天气数据');

  const code = c.weather_code ?? 0;
  const daily = data.daily;
  const hourly = data.hourly;

  const forecast: ForecastDay[] = [];
  if (daily?.time) {
    for (let i = 0; i < Math.min(daily.time.length, 7); i++) {
      const d = new Date(daily.time[i]);
      forecast.push({
        date: `${d.getMonth() + 1}/${d.getDate()}`,
        weekday: i === 0 ? '今天' : WEEKDAYS[d.getDay()],
        tempMin: Math.round(daily.temperature_2m_min[i]),
        tempMax: Math.round(daily.temperature_2m_max[i]),
        conditionCode: daily.weather_code[i] ?? 0,
        condition: WMO_CODES[daily.weather_code[i]] || '未知',
      });
    }
  }

  const hourlyData: HourlyData[] = [];
  if (hourly?.time) {
    const nowHour = new Date().getHours();
    const todayStr = new Date().toISOString().slice(0, 10);
    const startIdx = hourly.time.findIndex(
      (t) => t.startsWith(todayStr) && parseInt(t.slice(11, 13), 10) >= nowHour
    );
    const begin = startIdx >= 0 ? startIdx : 0;
    for (let i = begin; i < Math.min(begin + 24, hourly.time.length); i++) {
      hourlyData.push({
        time: hourly.time[i].slice(11, 16),
        temp: Math.round(hourly.temperature_2m[i]),
        conditionCode: hourly.weather_code[i] ?? 0,
      });
    }
  }

  return {
    temp: Math.round(c.temperature_2m),
    feelsLike: Math.round(c.apparent_temperature ?? c.temperature_2m),
    condition: WMO_CODES[code] || '未知',
    conditionCode: code,
    location: loc.displayName,
    locationSource: loc.source,
    humidity: Math.round(c.relative_humidity_2m ?? 0),
    wind: Math.round(c.wind_speed_10m ?? 0),
    visibility: Math.round((c.visibility ?? 0) / 1000),
    pressure: Math.round(c.surface_pressure ?? 0),
    uvIndex: 0,
    tempMin: forecast[0]?.tempMin ?? Math.round(c.temperature_2m),
    tempMax: forecast[0]?.tempMax ?? Math.round(c.temperature_2m),
    forecast,
    hourly: hourlyData,
    lat: loc.lat,
    lon: loc.lon,
  };
};

const getWeatherIcon = (code: number, size = 32) => {
  const cls = size <= 16 ? 'inline' : '';
  if (code >= 95) return <CloudLightning size={size} className={`text-yellow-300 ${cls}`} />;
  if (code >= 80) return <CloudRain size={size} className={`text-blue-300 ${cls}`} />;
  if (code >= 71) return <CloudSnow size={size} className={`text-blue-100 ${cls}`} />;
  if (code >= 61) return <CloudRain size={size} className={`text-blue-300 ${cls}`} />;
  if (code >= 51) return <CloudDrizzle size={size} className={`text-blue-200 ${cls}`} />;
  if (code >= 45) return <CloudFog size={size} className={`text-gray-300 ${cls}`} />;
  if (code === 3) return <Cloud size={size} className={`text-white ${cls}`} />;
  if (code === 2) return <CloudSun size={size} className={`text-yellow-100 ${cls}`} />;
  if (code === 1) return <CloudSun size={size} className={`text-yellow-200 ${cls}`} />;
  return <Sun size={size} className={`text-yellow-400 ${cls}`} />;
};

const WeatherDetail = ({
  weather,
  onClose,
  onRefreshLocation,
  onSelectLocation,
  onResetAutoLocation,
  refreshing,
}: {
  weather: WeatherData;
  onClose: () => void;
  onRefreshLocation: () => void;
  onSelectLocation: (loc: LocationSearchResult) => void;
  onResetAutoLocation: () => void;
  refreshing: boolean;
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    setSearchedOnce(true);
    const items = await searchLocations(trimmed);
    setResults(items);
    setSearching(false);
  };

  const sourceLabel =
    weather.locationSource === 'manual'
      ? '手动'
      : weather.locationSource === 'geolocation'
        ? '精确定位'
        : '自动定位';

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-zinc-900/95 border border-white/10 rounded-2xl w-[480px] max-h-[82vh] overflow-y-auto shadow-2xl text-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin size={14} className="text-zinc-400 shrink-0" />
            <span className="text-sm text-zinc-200 truncate">{weather.location}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-400 shrink-0">
              {sourceLabel}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setShowPicker((v) => !v)}
              className="px-2 py-1 text-xs text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1"
              title="切换地区"
            >
              <Search size={12} />
              <span>切换</span>
            </button>
            <button
              onClick={onRefreshLocation}
              disabled={refreshing}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-40"
              title="重新定位并刷新天气"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button onClick={onClose} className="p-1.5 text-zinc-500 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        {showPicker && (
          <div className="mb-5 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                }}
                placeholder="输入城市或辖区名称，如 朝阳区、南山区..."
                className="flex-1 bg-zinc-950/70 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleSearch}
                disabled={searching || !query.trim()}
                className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-700 text-white rounded-lg transition-colors shrink-0"
              >
                {searching ? '搜索中' : '搜索'}
              </button>
            </div>

            {weather.locationSource === 'manual' && (
              <button
                onClick={() => {
                  setShowPicker(false);
                  onResetAutoLocation();
                }}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/20 rounded-lg transition-colors"
              >
                <LocateFixed size={12} />
                <span>恢复自动定位</span>
              </button>
            )}

            {results.length > 0 && (
              <div className="max-h-40 overflow-y-auto space-y-1 custom-scrollbar">
                {results.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setShowPicker(false);
                      onSelectLocation(item);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-white/10 transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="text-xs text-zinc-100 truncate">{item.displayName}</span>
                    <span className="text-[10px] text-zinc-500 truncate shrink-0">
                      {[item.admin1, item.country].filter(Boolean).join(' ')}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {searchedOnce && !searching && results.length === 0 && (
              <div className="text-center text-xs text-zinc-500 py-1">未找到匹配的地区</div>
            )}
          </div>
        )}

        <div className="flex items-center gap-6 mb-6">
          {getWeatherIcon(weather.conditionCode, 48)}
          <div>
            <div className="text-5xl font-light">{weather.temp}°</div>
            <div className="text-sm text-zinc-400 mt-1">{weather.condition}</div>
          </div>
          <div className="ml-auto text-right text-sm text-zinc-400">
            <div className="flex items-center gap-1 justify-end"><ArrowUp size={12} className="text-red-400" />{weather.tempMax}°</div>
            <div className="flex items-center gap-1 justify-end"><ArrowDown size={12} className="text-blue-400" />{weather.tempMin}°</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <Thermometer size={16} className="mx-auto text-orange-400 mb-1" />
            <div className="text-xs text-zinc-500">体感</div>
            <div className="text-sm font-medium">{weather.feelsLike}°</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <Droplets size={16} className="mx-auto text-blue-400 mb-1" />
            <div className="text-xs text-zinc-500">湿度</div>
            <div className="text-sm font-medium">{weather.humidity}%</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <Wind size={16} className="mx-auto text-teal-400 mb-1" />
            <div className="text-xs text-zinc-500">风速</div>
            <div className="text-sm font-medium">{weather.wind} km/h</div>
          </div>
          <div className="bg-white/5 rounded-xl p-3 text-center">
            <Eye size={16} className="mx-auto text-purple-400 mb-1" />
            <div className="text-xs text-zinc-500">能见度</div>
            <div className="text-sm font-medium">{weather.visibility} km</div>
          </div>
        </div>

        {weather.hourly.length > 0 && (
          <div className="mb-6">
            <h4 className="text-xs text-zinc-500 mb-3 uppercase tracking-wider">逐时预报</h4>
            <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
              {weather.hourly.slice(0, 12).map((h, i) => (
                <div key={i} className="flex flex-col items-center gap-1 min-w-[48px]">
                  <span className="text-[10px] text-zinc-500">{i === 0 ? '现在' : h.time}</span>
                  {getWeatherIcon(h.conditionCode, 16)}
                  <span className="text-xs font-medium">{h.temp}°</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {weather.forecast.length > 0 && (
          <div>
            <h4 className="text-xs text-zinc-500 mb-3 uppercase tracking-wider">7日预报</h4>
            <div className="space-y-2">
              {weather.forecast.map((d, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5">
                  <span className="text-xs text-zinc-400 w-10">{d.weekday}</span>
                  {getWeatherIcon(d.conditionCode, 16)}
                  <span className="text-[10px] text-zinc-500 flex-1">{d.condition}</span>
                  <span className="text-xs text-blue-400 w-8 text-right">{d.tempMin}°</span>
                  <div className="w-20 h-1 bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-orange-500 rounded-full"
                      style={{
                        marginLeft: `${((d.tempMin - (weather.forecast[0]?.tempMin ?? 0)) / Math.max((weather.forecast[0]?.tempMax ?? 1) - (weather.forecast[0]?.tempMin ?? 0), 1)) * 100}%`,
                        width: `${Math.max(((d.tempMax - d.tempMin) / Math.max((weather.forecast[0]?.tempMax ?? 1) - (weather.forecast[0]?.tempMin ?? 0), 1)) * 100, 20)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs text-orange-400 w-8">{d.tempMax}°</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const Weather = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const loadWeather = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const loc = await resolveWeatherLocation(forceRefresh);
      const data = await fetchWeather(loc);
      setWeather(data);
      log('天气加载完成:', data.location, data.temp + '°', data.condition);
    } catch (e: unknown) {
      logErr('天气加载失败:', e);
      const msg = e instanceof Error ? e.message : '获取天气失败';
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(false);
  }, [loadWeather]);

  const handleSelectLocation = useCallback(
    async (item: LocationSearchResult) => {
      const manualLoc: ResolvedLocation = {
        lat: item.lat,
        lon: item.lon,
        province: item.admin1 || '',
        city: item.admin2 || item.admin1 || item.name,
        district: item.name,
        displayName: item.displayName,
        source: 'manual',
      };
      setCustomLocation(manualLoc);
      await loadWeather(true);
    },
    [loadWeather]
  );

  const handleResetAutoLocation = useCallback(async () => {
    setCustomLocation(null);
    clearCachedAutoLocation();
    await loadWeather(true);
  }, [loadWeather]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center text-white">
        <Loader2 size={24} className="animate-spin opacity-50" />
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-white/60 text-sm gap-2 p-4">
        <span>{error || '无数据'}</span>
        <button
          onClick={() => loadWeather(true)}
          className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
        >
          <RefreshCw size={12} /> 重试
        </button>
      </div>
    );
  }

  return (
    <>
      <div
        className="w-full h-full flex flex-col justify-center items-center p-4 text-white select-none cursor-pointer hover:bg-white/5 rounded-xl transition-colors"
        onClick={() => setShowDetail(true)}
      >
        <div className="flex items-center gap-4">
          {getWeatherIcon(weather.conditionCode)}
          <div className="flex flex-col">
            <span className="text-4xl font-light">{weather.temp}°</span>
            <span className="text-sm opacity-80">{weather.condition}</span>
          </div>
        </div>
        <div className="flex gap-4 mt-3 text-xs opacity-70">
          <div className="flex items-center gap-1">
            <Wind size={12} />
            <span>{weather.wind} km/h</span>
          </div>
          <div>湿度: {weather.humidity}%</div>
        </div>
        <div className="mt-1 text-xs font-medium tracking-wider flex items-center gap-1 opacity-70 max-w-full">
          <MapPin size={10} className="shrink-0" />
          <span className="truncate">{weather.location}</span>
        </div>
      </div>
      {showDetail &&
        createPortal(
          <WeatherDetail
            weather={weather}
            onClose={() => setShowDetail(false)}
            onRefreshLocation={() => loadWeather(true)}
            onSelectLocation={handleSelectLocation}
            onResetAutoLocation={handleResetAutoLocation}
            refreshing={refreshing}
          />,
          document.body
        )}
    </>
  );
};
