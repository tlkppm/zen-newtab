import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Cloud, CloudRain, CloudSun, Sun, Wind, CloudSnow, CloudLightning, Loader2, MapPin, CloudFog, CloudDrizzle, Droplets, Eye, Thermometer, ArrowDown, ArrowUp, X, RefreshCw } from 'lucide-react';

const log = (...args: any[]) => console.log('[Weather]', ...args);
const logErr = (...args: any[]) => console.error('[Weather]', ...args);

interface WeatherData {
  temp: number;
  feelsLike: number;
  condition: string;
  conditionCode: number;
  location: string;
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

const fetchWithTimeout = async (url: string, opts: RequestInit = {}, ms = 8000): Promise<Response> => {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    clearTimeout(id);
    return res;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
};

const reverseGeocode = async (lat: number, lon: number): Promise<string> => {
  const apis = [
    {
      url: `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=zh&zoom=10`,
      parse: (d: any) => d.address?.city || d.address?.town || d.address?.county || d.address?.state || '',
    },
    {
      url: `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh`,
      parse: (d: any) => d.city || d.locality || d.principalSubdivision || '',
    },
  ];
  for (const api of apis) {
    try {
      log('反向地理编码:', api.url.split('?')[0]);
      const res = await fetchWithTimeout(api.url, {
        headers: { 'User-Agent': 'ZenNewTab/1.0' }
      }, 5000);
      if (!res.ok) { log('反向地理编码 HTTP', res.status); continue; }
      const data = await res.json();
      const name = api.parse(data);
      if (name) { log('反向地理编码成功:', name); return name; }
    } catch (e) { logErr('反向地理编码失败:', (api.url.split('?')[0]), e); }
  }
  return '';
};

const getLocation = async (): Promise<{ lat: number; lon: number; city: string }> => {
  const tryBrowserGeo = (): Promise<{ lat: number; lon: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) { resolve(null); return; }
      const timer = setTimeout(() => resolve(null), 8000);
      navigator.geolocation.getCurrentPosition(
        (pos) => { clearTimeout(timer); resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }); },
        () => { clearTimeout(timer); resolve(null); },
        { timeout: 7000, enableHighAccuracy: false }
      );
    });
  };

  log('尝试浏览器 Geolocation...');
  const geoResult = await tryBrowserGeo();
  if (geoResult) {
    log('浏览器定位成功:', geoResult.lat, geoResult.lon);
    const city = await reverseGeocode(geoResult.lat, geoResult.lon) || '未知位置';
    return { ...geoResult, city };
  }
  log('浏览器定位失败，尝试 IP 定位...');

  const ipApis = [
    {
      url: 'https://ipapi.co/json/',
      parse: (d: any) => ({ lat: d.latitude, lon: d.longitude, fallbackCity: d.city || d.region || '' }),
    },
    {
      url: 'https://ipwho.is/',
      parse: (d: any) => ({ lat: d.latitude, lon: d.longitude, fallbackCity: d.city || d.region || '' }),
    },
  ];

  for (const api of ipApis) {
    try {
      log('尝试 IP 定位:', api.url);
      const res = await fetchWithTimeout(api.url);
      if (!res.ok) { log('IP 定位 HTTP', res.status); continue; }
      const data = await res.json();
      const loc = api.parse(data);
      if (loc.lat && loc.lon) {
        log('IP 定位坐标:', loc.lat, loc.lon);
        const city = await reverseGeocode(loc.lat, loc.lon) || loc.fallbackCity || '未知';
        return { lat: loc.lat, lon: loc.lon, city };
      }
    } catch (e) { logErr('IP 定位失败:', api.url, e); }
  }

  throw new Error('无法获取位置信息，请允许浏览器定位权限');
};

const fetchWeather = async (lat: number, lon: number, city: string): Promise<WeatherData> => {
  log('获取天气数据:', lat, lon, city);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min&hourly=temperature_2m,weather_code&timezone=auto&forecast_days=7`;
  
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const data = await res.json();
  log('Open-Meteo 响应:', data);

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
    const startIdx = hourly.time.findIndex((t: string) => t.startsWith(todayStr) && parseInt(t.slice(11, 13)) >= nowHour);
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
    location: city,
    humidity: Math.round(c.relative_humidity_2m ?? 0),
    wind: Math.round(c.wind_speed_10m ?? 0),
    visibility: Math.round((c.visibility ?? 0) / 1000),
    pressure: Math.round(c.surface_pressure ?? 0),
    uvIndex: 0,
    tempMin: forecast[0]?.tempMin ?? Math.round(c.temperature_2m),
    tempMax: forecast[0]?.tempMax ?? Math.round(c.temperature_2m),
    forecast,
    hourly: hourlyData,
    lat, lon,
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

const WeatherDetail = ({ weather, onClose }: { weather: WeatherData; onClose: () => void }) => {
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="bg-zinc-900/95 border border-white/10 rounded-2xl w-[480px] max-h-[80vh] overflow-y-auto shadow-2xl text-white p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-zinc-400" />
            <span className="text-sm text-zinc-300">{weather.location}</span>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-500 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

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
                    <div className="h-full bg-gradient-to-r from-blue-500 to-orange-500 rounded-full"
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
  const [error, setError] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const loc = await getLocation();
      const data = await fetchWeather(loc.lat, loc.lon, loc.city);
      setWeather(data);
      log('天气加载完成:', data.location, data.temp + '°', data.condition);
    } catch (e: any) {
      logErr('天气加载失败:', e);
      setError(e.message || '获取天气失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadWeather(); }, [loadWeather]);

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
        <button onClick={loadWeather} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors">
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
        <div className="mt-1 text-xs font-medium tracking-wider flex items-center gap-1 opacity-60">
          <MapPin size={10} />
          {weather.location}
        </div>
      </div>
      {showDetail && createPortal(
        <WeatherDetail weather={weather} onClose={() => setShowDetail(false)} />,
        document.body
      )}
    </>
  );
};
