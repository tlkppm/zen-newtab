export interface ResolvedLocation {
  lat: number;
  lon: number;
  city: string;
  district: string;
  province: string;
  displayName: string;
  source: 'manual' | 'geolocation' | 'ip';
}

export interface LocationSearchResult {
  id: number;
  name: string;
  admin1?: string;
  admin2?: string;
  country?: string;
  countryCode?: string;
  lat: number;
  lon: number;
  displayName: string;
}

const CUSTOM_LOCATION_KEY = 'zen-weather-custom-location';
const CACHED_AUTO_LOCATION_KEY = 'zen-weather-auto-location-cache';
const AUTO_CACHE_TTL = 30 * 60 * 1000;

interface CachedLocation {
  timestamp: number;
  location: ResolvedLocation;
}

interface BigDataCloudAdmin {
  name?: string;
  adminLevel?: number;
  order?: number;
}

interface BigDataCloudResponse {
  principalSubdivision?: string;
  city?: string;
  locality?: string;
  countryCode?: string;
  localityInfo?: {
    administrative?: BigDataCloudAdmin[];
  };
}

interface NominatimResponse {
  address?: {
    state?: string;
    province?: string;
    city?: string;
    municipality?: string;
    prefecture?: string;
    city_district?: string;
    district?: string;
    county?: string;
    suburb?: string;
    town?: string;
    borough?: string;
  };
}

interface OpenMeteoGeoItem {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  admin2?: string;
  feature_code?: string;
  population?: number;
}

interface IpRawResult {
  lat?: number;
  lon?: number;
  province: string;
  city: string;
  district: string;
  isChina: boolean;
}

const normalizeAdminCore = (name: string): string =>
  name
    .trim()
    .replace(/(特别行政区|维吾尔自治区|回族自治区|壮族自治区|自治区|自治州|自治县|自治旗|地区|盟|省|市)$/u, '');

const stripDistrictSuffix = (name: string): string => {
  const trimmed = name.trim();
  const stripped = trimmed.replace(/(自治县|自治旗|管理区|开发区|示范区|新区|林区|特区|区|县|市|旗)$/u, '');
  return stripped.length >= 2 ? stripped : trimmed;
};

const hasDistrictSuffix = (name: string): boolean =>
  /(区|县|旗|市|林区|特区)$/u.test(name.trim());

const cleanSegment = (value?: string | null): string => {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed || trimmed === '0' || trimmed === 'None' || trimmed === 'null' || trimmed === '未知') {
    return '';
  }
  return trimmed;
};

export const formatLocationDisplay = (
  cityRaw: string,
  districtRaw: string,
  provinceRaw = ''
): string => {
  const province = cleanSegment(provinceRaw);
  const city = cleanSegment(cityRaw) || province;
  let district = cleanSegment(districtRaw);

  if (city && district && district.startsWith(city) && district.length > city.length) {
    district = district.slice(city.length).trim();
  }

  const cityCore = normalizeAdminCore(city);
  const districtCore = normalizeAdminCore(district);

  if (city && district && cityCore && districtCore && cityCore !== districtCore && city !== district) {
    const shortCity = city.endsWith('市') && city.length <= 5 ? city.slice(0, -1) : city;
    return `${shortCity} ${district}`;
  }

  return district || city || province || '未知位置';
};

export const fetchWithTimeout = async (
  url: string,
  opts: RequestInit = {},
  ms = 6000
): Promise<Response> => {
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

const parseBigDataCloud = (data: BigDataCloudResponse) => {
  const admins = Array.isArray(data.localityInfo?.administrative)
    ? data.localityInfo.administrative
    : [];

  const findByLevel = (level: number) =>
    cleanSegment(admins.find((a) => a.adminLevel === level)?.name);

  const province = cleanSegment(data.principalSubdivision) || findByLevel(4);
  const level5 = findByLevel(5);
  const level6 = findByLevel(6);
  const level7 = findByLevel(7);

  const city = level5 || cleanSegment(data.city) || province;
  const locality = cleanSegment(data.locality);

  let district = '';
  const candidates = [level6, locality, level7];
  const cityCore = normalizeAdminCore(city);
  const provinceCore = normalizeAdminCore(province);

  for (const candidate of candidates) {
    if (!candidate) continue;
    const core = normalizeAdminCore(candidate);
    if (core && core !== cityCore && core !== provinceCore && candidate !== city) {
      district = candidate;
      break;
    }
  }

  return { province, city, district };
};

export const reverseGeocode = async (
  lat: number,
  lon: number
): Promise<{ province: string; city: string; district: string; displayName: string }> => {
  let best = { province: '', city: '', district: '' };

  try {
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh-Hans`;
    const res = await fetchWithTimeout(bdcUrl, {}, 5000);
    if (res.ok) {
      const data = (await res.json()) as BigDataCloudResponse;
      best = parseBigDataCloud(data);
      if (best.district) {
        return {
          ...best,
          displayName: formatLocationDisplay(best.city, best.district, best.province),
        };
      }
    }
  } catch (e) {
    console.warn('[Weather] BigDataCloud reverse geocode failed:', e);
  }

  try {
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=zh-CN,zh&zoom=14`;
    const res = await fetchWithTimeout(
      nomUrl,
      { headers: { 'Accept-Language': 'zh-CN,zh;q=0.9' } },
      4000
    );
    if (res.ok) {
      const data = (await res.json()) as NominatimResponse;
      const addr = data.address;
      if (addr) {
        const province = cleanSegment(addr.state || addr.province) || best.province;
        const city =
          cleanSegment(addr.city || addr.municipality || addr.prefecture) || best.city || province;
        const district =
          cleanSegment(
            addr.city_district ||
              addr.district ||
              addr.county ||
              addr.borough ||
              addr.suburb ||
              addr.town
          ) || best.district;
        best = { province, city, district };
      }
    }
  } catch (e) {
    console.warn('[Weather] Nominatim reverse geocode failed:', e);
  }

  return {
    ...best,
    displayName: formatLocationDisplay(best.city, best.district, best.province),
  };
};

const geocodeByOpenMeteo = async (
  query: string,
  provinceHint = '',
  cityHint = '',
  isChina = true
): Promise<{ lat: number; lon: number } | null> => {
  const cleaned = cleanSegment(query);
  if (!cleaned) return null;

  const stripped = stripDistrictSuffix(cleaned);
  const preferOriginal = cleaned.endsWith('市');
  const searchTerms = Array.from(
    new Set((preferOriginal ? [cleaned, stripped] : [stripped, cleaned]).filter((t) => t.length >= 2))
  );

  const provCore = normalizeAdminCore(provinceHint);
  const cityCore = normalizeAdminCore(cityHint);

  for (const term of searchTerms) {
    try {
      const countryParam = isChina ? '&countryCode=CN' : '';
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&language=zh&count=10${countryParam}`;
      const res = await fetchWithTimeout(url, {}, 5000);
      if (!res.ok) continue;
      const data = (await res.json()) as { results?: OpenMeteoGeoItem[] };
      const results = data.results || [];
      if (results.length === 0) continue;

      const scoreItem = (item: OpenMeteoGeoItem): number => {
        let score = 0;
        const a1 = normalizeAdminCore(item.admin1 || '');
        const a2 = normalizeAdminCore(item.admin2 || '');
        const nameCore = stripDistrictSuffix(item.name || '');

        if (cityCore && (a2 === cityCore || a1 === cityCore || a2.includes(cityCore))) score += 100;
        if (provCore && (a1 === provCore || a1.includes(provCore))) score += 60;
        if (nameCore === stripped) score += 30;
        if (item.feature_code?.startsWith('PPL')) score += 15;
        if (item.feature_code === 'PPLA3' || item.feature_code === 'PPLA2') score += 20;
        if (item.population) score += Math.min(item.population / 100000, 10);
        return score;
      };

      const ranked = [...results].sort((a, b) => scoreItem(b) - scoreItem(a));
      const top = ranked[0];
      if (!top) continue;

      if (isChina && top.country_code && top.country_code !== 'CN') {
        continue;
      }

      if ((cityCore || provCore) && scoreItem(top) < 60 && results.length > 1) {
        continue;
      }

      return { lat: top.latitude, lon: top.longitude };
    } catch (e) {
      console.warn('[Weather] Open-Meteo geocode failed for', term, e);
    }
  }

  return null;
};

const fetchMir6Ip = async (): Promise<IpRawResult | null> => {
  try {
    const res = await fetchWithTimeout('https://api.mir6.com/api/ip_json', {}, 4500);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: number;
      data?: {
        country?: string;
        countryCode?: string;
        province?: string;
        city?: string;
        districts?: string;
      };
    };
    const d = json.data;
    if (json.code !== 200 || !d) return null;
    const isChina = d.countryCode === 'CN' || d.country === '中国';
    return {
      province: cleanSegment(d.province),
      city: cleanSegment(d.city),
      district: cleanSegment(d.districts),
      isChina,
    };
  } catch {
    return null;
  }
};

const fetchVoreIp = async (): Promise<IpRawResult | null> => {
  try {
    const res = await fetchWithTimeout('https://api.vore.top/api/IPdata', {}, 4500);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: number;
      ipinfo?: { cnip?: boolean };
      ipdata?: { info1?: string; info2?: string; info3?: string };
      detail?: {
        country_code?: string;
        state?: string;
        city?: string;
        district?: string;
        latitude?: string | number;
        longitude?: string | number;
      } | null;
    };
    if (json.code !== 200) return null;
    const detail = json.detail;
    const lat = detail?.latitude ? Number(detail.latitude) : undefined;
    const lon = detail?.longitude ? Number(detail.longitude) : undefined;
    const isChina = Boolean(json.ipinfo?.cnip || detail?.country_code === 'CN');
    return {
      lat: Number.isFinite(lat) ? lat : undefined,
      lon: Number.isFinite(lon) ? lon : undefined,
      province: cleanSegment(json.ipdata?.info1 || detail?.state),
      city: cleanSegment(json.ipdata?.info2 || detail?.city),
      district: cleanSegment(json.ipdata?.info3 || detail?.district),
      isChina,
    };
  } catch {
    return null;
  }
};

const fetchBackgroundCnCoords = async (): Promise<IpRawResult | null> => {
  const tryRuntime = (): Promise<IpRawResult | null> =>
    new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        resolve(null);
        return;
      }
      const timer = setTimeout(() => resolve(null), 4500);
      try {
        chrome.runtime.sendMessage({ type: 'GET_IP_LOCATION' }, (response) => {
          clearTimeout(timer);
          const payload = response as { success?: boolean; data?: IpRawResult } | undefined;
          if (chrome.runtime.lastError || !payload?.success || !payload.data) {
            resolve(null);
            return;
          }
          resolve(payload.data);
        });
      } catch {
        clearTimeout(timer);
        resolve(null);
      }
    });

  const fromBg = await tryRuntime();
  if (fromBg) return fromBg;

  const directSources: Array<{
    url: string;
    parse: (d: Record<string, unknown>) => IpRawResult | null;
  }> = [
    {
      url: 'https://uapis.cn/api/v1/network/myip',
      parse: (d) => {
        const lat = Number(d.latitude);
        const lon = Number(d.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        const region = typeof d.region === 'string' ? d.region.split(/\s+/) : [];
        return {
          lat,
          lon,
          province: cleanSegment(region[1]),
          city: cleanSegment(region[2]),
          district: cleanSegment(region[3]),
          isChina: region[0] === '中国',
        };
      },
    },
    {
      url: 'https://ip9.com.cn/get',
      parse: (d) => {
        const inner = d.data as Record<string, unknown> | undefined;
        if (!inner) return null;
        const lat = Number(inner.lat);
        const lon = Number(inner.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
          lat,
          lon,
          province: cleanSegment(String(inner.prov || '')),
          city: cleanSegment(String(inner.city || '')),
          district: cleanSegment(String(inner.area || '')),
          isChina: String(inner.country_code || '').toLowerCase() === 'cn',
        };
      },
    },
  ];

  for (const src of directSources) {
    try {
      const res = await fetchWithTimeout(src.url, {}, 3500);
      if (!res.ok) continue;
      const json = (await res.json()) as Record<string, unknown>;
      const parsed = src.parse(json);
      if (parsed) return parsed;
    } catch {
      continue;
    }
  }

  return null;
};

const fetchGlobalIp = async (): Promise<IpRawResult | null> => {
  const globalSources: Array<{
    url: string;
    parse: (d: Record<string, unknown>) => IpRawResult | null;
  }> = [
    {
      url: 'https://ipwho.is/',
      parse: (d) => {
        if (d.success === false) return null;
        const lat = Number(d.latitude);
        const lon = Number(d.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
          lat,
          lon,
          province: cleanSegment(String(d.region || '')),
          city: cleanSegment(String(d.city || '')),
          district: '',
          isChina: String(d.country_code || '').toUpperCase() === 'CN',
        };
      },
    },
    {
      url: 'https://get.geojs.io/v1/ip/geo.json',
      parse: (d) => {
        const lat = Number(d.latitude);
        const lon = Number(d.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
          lat,
          lon,
          province: cleanSegment(String(d.region || '')),
          city: cleanSegment(String(d.city || '')),
          district: '',
          isChina: String(d.country_code || '').toUpperCase() === 'CN',
        };
      },
    },
  ];

  for (const src of globalSources) {
    try {
      const res = await fetchWithTimeout(src.url, {}, 4500);
      if (!res.ok) continue;
      const json = (await res.json()) as Record<string, unknown>;
      const parsed = src.parse(json);
      if (parsed) return parsed;
    } catch {
      continue;
    }
  }

  return null;
};

const pickBetterDistrict = (a: string, b: string): string => {
  if (!a) return b;
  if (!b) return a;
  if (hasDistrictSuffix(a) && !hasDistrictSuffix(b)) return a;
  if (hasDistrictSuffix(b) && !hasDistrictSuffix(a)) return b;
  return a.length >= b.length ? a : b;
};

const isInChinaBounds = (lat?: number, lon?: number): boolean =>
  lat !== undefined && lon !== undefined && lat >= 15 && lat <= 55 && lon >= 70 && lon <= 138;

const isSameCity = (a: string, b: string): boolean => {
  const coreA = normalizeAdminCore(a);
  const coreB = normalizeAdminCore(b);
  if (!coreA || !coreB) return true;
  return coreA === coreB || coreA.includes(coreB) || coreB.includes(coreA);
};

const getIpLocation = async (): Promise<ResolvedLocation | null> => {
  const [mir6, vore] = await Promise.all([fetchMir6Ip(), fetchVoreIp()]);
  const allSources = [mir6, vore].filter((r): r is IpRawResult => Boolean(r));
  const cnSources = allSources.filter((r) => r.isChina);
  const detectedForeign = allSources.length > 0 && cnSources.length === 0;

  if (!detectedForeign) {
    let province = '';
    let city = '';
    let district = '';
    let lat: number | undefined;
    let lon: number | undefined;

    for (const src of cnSources) {
      if (!province && src.province) province = src.province;
      if (!city && src.city) city = src.city;
      if (src.district && isSameCity(city, src.city)) {
        district = pickBetterDistrict(district, src.district);
      }
      if (
        lat === undefined &&
        lon === undefined &&
        isInChinaBounds(src.lat, src.lon) &&
        isSameCity(city, src.city)
      ) {
        lat = src.lat;
        lon = src.lon;
      }
    }

    if ((lat === undefined || lon === undefined) && (district || city)) {
      const geoCoords =
        (district && (await geocodeByOpenMeteo(district, province, city, true))) ||
        (city && (await geocodeByOpenMeteo(city, province, '', true))) ||
        null;
      if (geoCoords && isInChinaBounds(geoCoords.lat, geoCoords.lon)) {
        lat = geoCoords.lat;
        lon = geoCoords.lon;
      }
    }

    if (lat === undefined || lon === undefined || !district) {
      const cnCoords = await fetchBackgroundCnCoords();
      if (cnCoords && cnCoords.isChina && isSameCity(city, cnCoords.city)) {
        if (lat === undefined && isInChinaBounds(cnCoords.lat, cnCoords.lon)) {
          lat = cnCoords.lat;
          lon = cnCoords.lon;
        }
        if (!province && cnCoords.province) province = cnCoords.province;
        if (!city && cnCoords.city) city = cnCoords.city;
        if (!district && cnCoords.district) district = cnCoords.district;
      }
    }

    if (lat !== undefined && lon !== undefined) {
      if (!district || !hasDistrictSuffix(district)) {
        const rev = await reverseGeocode(lat, lon);
        if (rev.district && isSameCity(city, rev.city)) {
          district = pickBetterDistrict(district, rev.district);
        }
        if (!city && rev.city) city = rev.city;
        if (!province && rev.province) province = rev.province;
      }

      return {
        lat,
        lon,
        province,
        city,
        district,
        displayName: formatLocationDisplay(city, district, province),
        source: 'ip',
      };
    }
  }

  const globalLoc = await fetchGlobalIp();
  if (globalLoc && globalLoc.lat !== undefined && globalLoc.lon !== undefined) {
    const rev = await reverseGeocode(globalLoc.lat, globalLoc.lon);
    const province = rev.province || globalLoc.province;
    const city = rev.city || globalLoc.city;
    const district = rev.district || globalLoc.district;
    return {
      lat: globalLoc.lat,
      lon: globalLoc.lon,
      province,
      city,
      district,
      displayName: formatLocationDisplay(city, district, province),
      source: 'ip',
    };
  }

  return null;
};

const tryBrowserGeo = async (): Promise<{ lat: number; lon: number } | null> => {
  if (!navigator.geolocation) return null;

  if (navigator.permissions?.query) {
    try {
      const status = await navigator.permissions.query({ name: 'geolocation' });
      if (status.state === 'denied') return null;
    } catch (e) {
      console.warn('[Weather] Permission query unsupported:', e);
    }
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 4500);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        clearTimeout(timer);
        resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
      { timeout: 4000, enableHighAccuracy: true, maximumAge: 300000 }
    );
  });
};

export const getCustomLocation = (): ResolvedLocation | null => {
  try {
    const raw = localStorage.getItem(CUSTOM_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ResolvedLocation;
    if (Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon) && parsed.displayName) {
      return { ...parsed, source: 'manual' };
    }
    return null;
  } catch {
    return null;
  }
};

export const setCustomLocation = (loc: ResolvedLocation | null) => {
  try {
    if (!loc) {
      localStorage.removeItem(CUSTOM_LOCATION_KEY);
    } else {
      localStorage.setItem(CUSTOM_LOCATION_KEY, JSON.stringify({ ...loc, source: 'manual' }));
    }
  } catch (e) {
    console.warn('[Weather] Failed to persist custom location:', e);
  }
};

const getCachedAutoLocation = (): ResolvedLocation | null => {
  try {
    const raw = localStorage.getItem(CACHED_AUTO_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLocation;
    if (
      Date.now() - parsed.timestamp < AUTO_CACHE_TTL &&
      Number.isFinite(parsed.location?.lat) &&
      Number.isFinite(parsed.location?.lon) &&
      parsed.location?.displayName
    ) {
      return parsed.location;
    }
    return null;
  } catch {
    return null;
  }
};

const saveCachedAutoLocation = (location: ResolvedLocation) => {
  try {
    const payload: CachedLocation = { timestamp: Date.now(), location };
    localStorage.setItem(CACHED_AUTO_LOCATION_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('[Weather] Failed to cache auto location:', e);
  }
};

export const clearCachedAutoLocation = () => {
  try {
    localStorage.removeItem(CACHED_AUTO_LOCATION_KEY);
  } catch (e) {
    console.warn('[Weather] Failed to clear location cache:', e);
  }
};

export const resolveWeatherLocation = async (forceRefresh = false): Promise<ResolvedLocation> => {
  const custom = getCustomLocation();
  if (custom) return custom;

  if (!forceRefresh) {
    const cached = getCachedAutoLocation();
    if (cached) return cached;
  }

  const ipPromise = getIpLocation();
  const geoCoords = await tryBrowserGeo();

  if (geoCoords) {
    const rev = await reverseGeocode(geoCoords.lat, geoCoords.lon);
    const { province, city } = rev;
    let { district } = rev;

    if (!district) {
      const ipFallback = await ipPromise;
      if (ipFallback?.district && normalizeAdminCore(ipFallback.city) === normalizeAdminCore(city)) {
        district = ipFallback.district;
      }
    }

    const resolved: ResolvedLocation = {
      lat: geoCoords.lat,
      lon: geoCoords.lon,
      province,
      city,
      district,
      displayName: formatLocationDisplay(city, district, province),
      source: 'geolocation',
    };
    saveCachedAutoLocation(resolved);
    return resolved;
  }

  const ipResult = await ipPromise;
  if (ipResult) {
    saveCachedAutoLocation(ipResult);
    return ipResult;
  }

  throw new Error('无法获取位置信息，请检查网络或手动选择所在地区');
};

export const searchLocations = async (query: string): Promise<LocationSearchResult[]> => {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const searchTerms = Array.from(
    new Set([trimmed, stripDistrictSuffix(trimmed)].filter((t) => t.length >= 1))
  );

  for (const term of searchTerms) {
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&language=zh&count=8`;
      const res = await fetchWithTimeout(url, {}, 5000);
      if (!res.ok) continue;
      const data = (await res.json()) as { results?: OpenMeteoGeoItem[] };
      const results = data.results || [];
      if (results.length === 0) continue;

      return results.map((item) => {
        const city = item.admin2 || item.admin1 || '';
        const district = item.name;
        const displayName = formatLocationDisplay(city, district, item.admin1 || '');
        return {
          id: item.id,
          name: item.name,
          admin1: item.admin1,
          admin2: item.admin2,
          country: item.country,
          countryCode: item.country_code,
          lat: item.latitude,
          lon: item.longitude,
          displayName,
        };
      });
    } catch {
      continue;
    }
  }

  return [];
};
