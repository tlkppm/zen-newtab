export interface UpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
  downloadUrl: string;
  releaseNotes: string;
  publishedAt: string;
  source?: string;
  error?: string;
}

const REPO_URL = 'https://github.com/tlkppm/zen-newtab';
const DEFAULT_DOWNLOAD_URL = `${REPO_URL}/releases/latest/download/zen-newtab.zip`;
const UPDATE_CACHE_KEY = 'zen-update-check-cache';
const SKIPPED_VERSION_KEY = 'zen-dismissed-update';
const SNOOZE_KEY = 'zen-snoozed-update';
const CACHE_TTL_MS = 4 * 60 * 60 * 1000;

interface UpdateCachePayload {
  timestamp: number;
  currentVersion: string;
  info: UpdateInfo;
}

interface SnoozePayload {
  version: string;
  until: number;
}

export const normalizeVersion = (raw?: string | null): string =>
  String(raw || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0];

export const getCurrentVersion = (): string => {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime?.getManifest) {
      const manifestVersion = chrome.runtime.getManifest()?.version;
      if (manifestVersion) return normalizeVersion(manifestVersion);
    }
  } catch (e) {
    console.warn('[Update] Failed to read manifest version:', e);
  }
  return typeof __APP_VERSION__ !== 'undefined' ? normalizeVersion(__APP_VERSION__) : '1.2.1';
};

export const getBuildDate = (): string =>
  typeof __BUILD_DATE__ !== 'undefined' ? __BUILD_DATE__ : '2026-08-25';

export const compareVersions = (v1: string, v2: string): number => {
  const parts1 = normalizeVersion(v1)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const parts2 = normalizeVersion(v2)
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(parts1.length, parts2.length);
  for (let i = 0; i < len; i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
};

const fetchWithTimeout = async (
  url: string,
  opts: RequestInit = {},
  ms = 7000
): Promise<Response> => {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
};

const readCache = (currentVersion: string): UpdateInfo | null => {
  try {
    const raw = localStorage.getItem(UPDATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UpdateCachePayload;
    if (
      parsed.currentVersion === currentVersion &&
      Date.now() - parsed.timestamp < CACHE_TTL_MS &&
      parsed.info &&
      !parsed.info.error
    ) {
      return parsed.info;
    }
    return null;
  } catch {
    return null;
  }
};

const writeCache = (currentVersion: string, info: UpdateInfo) => {
  if (info.error) return;
  try {
    const payload: UpdateCachePayload = {
      timestamp: Date.now(),
      currentVersion,
      info,
    };
    localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('[Update] Failed to write cache:', e);
  }
};

const checkViaBackground = (currentVersion: string): Promise<UpdateInfo | null> =>
  new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      resolve(null);
      return;
    }
    const timer = setTimeout(() => resolve(null), 9000);
    try {
      chrome.runtime.sendMessage({ type: 'CHECK_UPDATE' }, (response) => {
        clearTimeout(timer);
        if (chrome.runtime.lastError || !response) {
          resolve(null);
          return;
        }
        const data = response as Partial<UpdateInfo>;
        if (!data.latestVersion && !data.error) {
          resolve(null);
          return;
        }
        const latestVersion = normalizeVersion(data.latestVersion || currentVersion);
        resolve({
          hasUpdate: !data.error && compareVersions(latestVersion, currentVersion) > 0,
          currentVersion,
          latestVersion,
          releaseUrl: data.releaseUrl || `${REPO_URL}/releases/tag/v${latestVersion}`,
          downloadUrl: data.downloadUrl || DEFAULT_DOWNLOAD_URL,
          releaseNotes: data.releaseNotes || '',
          publishedAt: data.publishedAt || '',
          source: data.source || 'background',
          error: data.error,
        });
      });
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });

const checkDirectMultiSource = async (currentVersion: string): Promise<UpdateInfo> => {
  let lastError = '无法连接更新服务器，请检查网络后重试';

  try {
    const res = await fetchWithTimeout(
      'https://api.github.com/repos/tlkppm/zen-newtab/releases/latest',
      {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
      },
      7000
    );
    if (res.ok) {
      const data = (await res.json()) as {
        tag_name?: string;
        html_url?: string;
        body?: string;
        published_at?: string;
        assets?: Array<{ name?: string; browser_download_url?: string }>;
      };
      const latestVersion = normalizeVersion(data.tag_name);
      if (latestVersion) {
        const zipAsset = Array.isArray(data.assets)
          ? data.assets.find((a) => typeof a.name === 'string' && a.name.endsWith('.zip'))
          : undefined;
        return {
          hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
          currentVersion,
          latestVersion,
          releaseUrl: data.html_url || `${REPO_URL}/releases/tag/v${latestVersion}`,
          downloadUrl: zipAsset?.browser_download_url || DEFAULT_DOWNLOAD_URL,
          releaseNotes: data.body || '',
          publishedAt: data.published_at || '',
          source: 'github-api',
        };
      }
    } else if (res.status === 403) {
      lastError = 'GitHub API 请求频率受限';
    } else {
      lastError = `GitHub API 返回 HTTP ${res.status}`;
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : 'GitHub 请求超时';
  }

  try {
    const res = await fetchWithTimeout(
      `https://cdn.jsdelivr.net/gh/tlkppm/zen-newtab@main/public/manifest.json?t=${Date.now()}`,
      { cache: 'no-store' },
      7000
    );
    if (res.ok) {
      const manifest = (await res.json()) as { version?: string };
      const latestVersion = normalizeVersion(manifest.version);
      if (latestVersion) {
        return {
          hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
          currentVersion,
          latestVersion,
          releaseUrl: `${REPO_URL}/releases/tag/v${latestVersion}`,
          downloadUrl: DEFAULT_DOWNLOAD_URL,
          releaseNotes: '',
          publishedAt: '',
          source: 'jsdelivr',
        };
      }
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : lastError;
  }

  try {
    const res = await fetchWithTimeout(
      `https://tlkppm.github.io/zen-newtab/updates.xml?t=${Date.now()}`,
      { cache: 'no-store' },
      7000
    );
    if (res.ok) {
      const xml = await res.text();
      const versionMatch = xml.match(/version=['"]([^'"]+)['"]/i);
      const codebaseMatch = xml.match(/codebase=['"]([^'"]+)['"]/i);
      const latestVersion = normalizeVersion(versionMatch?.[1]);
      if (latestVersion) {
        return {
          hasUpdate: compareVersions(latestVersion, currentVersion) > 0,
          currentVersion,
          latestVersion,
          releaseUrl: `${REPO_URL}/releases/tag/v${latestVersion}`,
          downloadUrl: codebaseMatch?.[1] || DEFAULT_DOWNLOAD_URL,
          releaseNotes: '',
          publishedAt: '',
          source: 'updates-xml',
        };
      }
    }
  } catch (err) {
    lastError = err instanceof Error ? err.message : lastError;
  }

  return {
    hasUpdate: false,
    currentVersion,
    latestVersion: currentVersion,
    releaseUrl: `${REPO_URL}/releases/latest`,
    downloadUrl: DEFAULT_DOWNLOAD_URL,
    releaseNotes: '',
    publishedAt: '',
    error: lastError,
  };
};

export const checkForUpdates = async (options?: { force?: boolean }): Promise<UpdateInfo> => {
  const currentVersion = getCurrentVersion();

  if (!options?.force) {
    const cached = readCache(currentVersion);
    if (cached) return cached;
  }

  const fromBg = await checkViaBackground(currentVersion);
  const result = fromBg && !fromBg.error ? fromBg : await checkDirectMultiSource(currentVersion);

  if (!result.error) {
    writeCache(currentVersion, result);
  }

  return result;
};

export const isVersionSkipped = (version: string): boolean => {
  try {
    return localStorage.getItem(SKIPPED_VERSION_KEY) === normalizeVersion(version);
  } catch {
    return false;
  }
};

export const skipVersion = (version: string) => {
  try {
    localStorage.setItem(SKIPPED_VERSION_KEY, normalizeVersion(version));
  } catch (e) {
    console.warn('[Update] Failed to save skipped version:', e);
  }
};

export const isUpdateSnoozed = (version: string): boolean => {
  try {
    const raw = localStorage.getItem(SNOOZE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as SnoozePayload;
    return parsed.version === normalizeVersion(version) && Date.now() < parsed.until;
  } catch {
    return false;
  }
};

export const snoozeUpdate = (version: string, hours = 24) => {
  try {
    const payload: SnoozePayload = {
      version: normalizeVersion(version),
      until: Date.now() + hours * 60 * 60 * 1000,
    };
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('[Update] Failed to save snooze state:', e);
  }
};
