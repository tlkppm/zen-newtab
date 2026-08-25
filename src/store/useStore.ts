import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AIProvider } from '../lib/aiService';

interface Shortcut {
  id: string;
  title: string;
  url: string;
}

export interface Tile {
  id: string;
  title?: string;
  url: string;
  color: string;
  icon: string;
  bgType?: 'color' | 'image';
  bgImage?: string; // id for DB lookup, or url
  // New fields for grid/slice support
  bgSlice?: {
      x: number; // percentage 0-100
      y: number; // percentage 0-100
      zoomX: number; // percentage (e.g. 200 for 2 cols)
      zoomY: number; // percentage (e.g. 200 for 2 rows)
  };
}

export type BackgroundType = 'image' | 'video';
export type SearchEngine = 'google' | 'bing' | 'baidu';

export interface CustomWidget {
  id: string;
  name: string;
  html: string;
  css: string;
  js: string;
  createdAt: number;
  updatedAt: number;
}

export interface LayoutItem {
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

interface AppState {
  // ... existing state ...
  backgroundType: BackgroundType;
  backgroundImage: string; // URL for image
  backgroundVideo: string | null;
  videoTimestamp: number;
  backgroundImageSource: 'url' | 'local';
  imageTimestamp: number;

  setBackgroundImage: (url: string) => void;
  setLocalImage: () => void;
  setBackgroundType: (type: BackgroundType) => void;
  updateVideoTimestamp: () => void;
  updateImageTimestamp: () => void;
  applyLocalImage: () => void;
  applyVideo: () => void;
  
  showSeconds: boolean;
  toggleShowSeconds: () => void;
  
  shortcuts: Shortcut[];
  addShortcut: (shortcut: Shortcut) => void;
  removeShortcut: (id: string) => void;

  tiles: Tile[];
  addTile: (tile: Tile) => void;
  removeTile: (id: string) => void;
  updateTile: (id: string, updates: Partial<Tile>) => void;
  setTiles: (tiles: Tile[]) => void;

  searchEngine: SearchEngine;
  setSearchEngine: (engine: SearchEngine) => void;

  // Layout State
  // We use Record<string, LayoutItem> to support dynamic keys (like individual tiles)
  layout: Record<string, LayoutItem>;
  updateLayout: (id: string, updates: Partial<LayoutItem>) => void;
  resetLayout: () => void;
  exportLayout: () => string;
  importLayout: (code: string) => boolean;

  customWidgets: CustomWidget[];
  addCustomWidget: (widget: CustomWidget) => void;
  updateCustomWidget: (id: string, updates: Partial<CustomWidget>) => void;
  removeCustomWidget: (id: string) => void;

  isNavBarVisible: boolean;
  toggleNavBar: () => void;

  showBookmarksOnStartup: boolean;
  toggleShowBookmarksOnStartup: () => void;

  bookmarkIconSize: 'small' | 'medium' | 'large';
  setBookmarkIconSize: (size: 'small' | 'medium' | 'large') => void;

  // Nav Bar Customization
  navBarConfig: {
    position: 'top' | 'bottom' | 'floating';
    style: 'glass' | 'solid' | 'transparent';
    x?: number; // for floating
    y?: number; // for floating
  };
  setNavBarConfig: (config: Partial<AppState['navBarConfig']>) => void;

  // Birthday System
  birthday: string | null; // MM-DD
  setBirthday: (date: string | null) => void;
  isBirthdayMode: boolean;
  setIsBirthdayMode: (isBirthday: boolean) => void;
  generatedBirthdayImage: string | null;
  setGeneratedBirthdayImage: (url: string | null) => void;
  lastGreetingDate: string | null; // YYYY-MM-DD
  setLastGreetingDate: (date: string | null) => void;
  preBirthdayBackground: { image: string; source: 'url' | 'local' } | null;
  setPreBirthdayBackground: (bg: { image: string; source: 'url' | 'local' } | null) => void;

  // AI API Configuration
  aiConfig: {
    provider: AIProvider;
    apiEndpoint: string;
    apiKey: string;
    model: string;
    temperature: number;
    systemPrompt: string;
    maxTokens: number;
    availableModels: string[];
  };
  setAiConfig: (config: Partial<AppState['aiConfig']>) => void;

  floatingBallEnabled: boolean;
  setFloatingBallEnabled: (enabled: boolean) => void;
}

const DEFAULT_LAYOUT = {
    clock: { id: 'clock', x: 0, y: -80, w: 600, h: 200, visible: true },
    search: { id: 'search', x: 0, y: 50, w: 500, h: 50, visible: true },
    shortcuts: { id: 'shortcuts', x: 0, y: 200, w: 800, h: 400, visible: false },
    mediaPlayer: { id: 'mediaPlayer', x: 300, y: 200, w: 300, h: 100, visible: false },
    weather: { id: 'weather', x: 300, y: -200, w: 250, h: 120, visible: false },
    quote: { id: 'quote', x: -300, y: 200, w: 300, h: 100, visible: false },
    date: { id: 'date', x: 0, y: -20, w: 400, h: 50, visible: false },
    calendar: { id: 'calendar', x: 400, y: -100, w: 360, h: 340, visible: false },
    todo: { id: 'todo', x: -400, y: 0, w: 300, h: 400, visible: false },
    memo: { id: 'memo', x: 400, y: 0, w: 300, h: 300, visible: false },
    pomodoro: { id: 'pomodoro', x: 0, y: 200, w: 300, h: 320, visible: false },
    devUtils: { id: 'devUtils', x: -300, y: -200, w: 300, h: 300, visible: false },
    focusSounds: { id: 'focusSounds', x: 300, y: 200, w: 280, h: 240, visible: false },
    deepBreath: { id: 'deepBreath', x: 0, y: 0, w: 300, h: 300, visible: false },
    analogClock: { id: 'analogClock', x: -450, y: -250, w: 200, h: 200, visible: false },
    worldClock: { id: 'worldClock', x: 450, y: -250, w: 260, h: 220, visible: false },
    countdownDay: { id: 'countdownDay', x: -450, y: 40, w: 220, h: 170, visible: false },
    daysCounter: { id: 'daysCounter', x: 450, y: 40, w: 220, h: 170, visible: false },
    stopwatch: { id: 'stopwatch', x: -180, y: -260, w: 240, h: 210, visible: false },
    quickTimer: { id: 'quickTimer', x: 180, y: -260, w: 240, h: 200, visible: false },
    timeProgress: { id: 'timeProgress', x: 0, y: -280, w: 300, h: 190, visible: false },
    calculator: { id: 'calculator', x: -520, y: 0, w: 230, h: 300, visible: false },
    unitConverter: { id: 'unitConverter', x: 520, y: 0, w: 260, h: 250, visible: false },
    passwordGen: { id: 'passwordGen', x: -250, y: 260, w: 270, h: 220, visible: false },
    colorTool: { id: 'colorTool', x: 250, y: 260, w: 250, h: 230, visible: false },
    textCounter: { id: 'textCounter', x: 0, y: 320, w: 300, h: 230, visible: false },
    randomPicker: { id: 'randomPicker', x: -520, y: 280, w: 240, h: 260, visible: false },
    diceRoller: { id: 'diceRoller', x: 520, y: 280, w: 220, h: 170, visible: false },
    affirmation: { id: 'affirmation', x: 0, y: -140, w: 320, h: 140, visible: false },
    moonPhase: { id: 'moonPhase', x: -160, y: 110, w: 190, h: 200, visible: false },
    habitTracker: { id: 'habitTracker', x: 160, y: 110, w: 300, h: 250, visible: false },
    waterTracker: { id: 'waterTracker', x: -350, y: -110, w: 220, h: 190, visible: false },
    eyeRest: { id: 'eyeRest', x: 350, y: -110, w: 220, h: 190, visible: false },
    lunarAlmanac: { id: 'lunarAlmanac', x: 0, y: 130, w: 280, h: 250, visible: false },
    about: { id: 'about', x: 0, y: 0, w: 400, h: 300, visible: false },
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // ... existing initial state ...
      backgroundType: 'image' as BackgroundType,
      backgroundImage: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=2070&auto=format&fit=crop',
      backgroundVideo: null,
      videoTimestamp: 0,
      backgroundImageSource: 'url' as const,
      imageTimestamp: 0,

      setBackgroundImage: (url) => set({ backgroundImage: url, backgroundImageSource: 'url', backgroundType: 'image' }),
      setLocalImage: () => set({ backgroundImageSource: 'local', backgroundType: 'image' }),
      updateImageTimestamp: () => set({ imageTimestamp: Date.now() }),
      setBackgroundType: (type) => set({ backgroundType: type }),
      updateVideoTimestamp: () => set({ videoTimestamp: Date.now() }),
      applyLocalImage: () => set({ backgroundImageSource: 'local', backgroundType: 'image', imageTimestamp: Date.now() }),
      applyVideo: () => set({ backgroundType: 'video', videoTimestamp: Date.now() }),

      showSeconds: false,
      toggleShowSeconds: () => set((state) => ({ showSeconds: !state.showSeconds })),
      
      shortcuts: [
        { id: '1', title: 'Google', url: 'https://www.google.com' },
        { id: '2', title: 'Bilibili', url: 'https://www.bilibili.com' },
        { id: '3', title: 'GitHub', url: 'https://github.com' },
      ],
      addShortcut: (shortcut) => set((state) => ({ shortcuts: [...state.shortcuts, shortcut] })),
      removeShortcut: (id) => set((state) => ({ shortcuts: state.shortcuts.filter((s) => s.id !== id) })),

      tiles: [
        // Default tiles
      ],
      addTile: (tile) => set((state) => {
          // Add a new layout entry for this tile
          const tileLayoutId = `tile_${tile.id}`;
          return {
              tiles: [...state.tiles, tile],
              layout: {
                  ...state.layout,
                  [tileLayoutId]: { 
                      id: tileLayoutId, 
                      x: 0, 
                      y: 0, 
                      w: 100, 
                      h: 100, 
                      visible: true 
                  }
              }
          };
      }),
      removeTile: (id) => set((state) => {
          const newLayout = { ...state.layout };
          delete newLayout[`tile_${id}`];
          return { 
              tiles: state.tiles.filter((t) => t.id !== id),
              layout: newLayout
          };
      }),
      updateTile: (id, updates) => set((state) => ({
        tiles: state.tiles.map((t) => (t.id === id ? { ...t, ...updates } : t))
      })),
      setTiles: (tiles) => set({ tiles }),

      searchEngine: 'google' as SearchEngine,
      setSearchEngine: (engine) => set({ searchEngine: engine }),

      // Layout State
      layout: DEFAULT_LAYOUT,
      updateLayout: (id, updates) => set((state) => ({
          layout: {
              ...state.layout,
              [id]: { ...state.layout[id], ...updates }
          }
      })),
      resetLayout: () => set((state) => {
          // Reset only the core widgets, but maybe we should keep tile layouts?
          // Or just reset everything.
          // For now, let's keep tile layouts if they exist, but reset core ones.
          const currentLayout = state.layout;
          const newLayout: Record<string, LayoutItem> = { ...DEFAULT_LAYOUT };
          
          // Preserve tile layouts but reset their positions? Or just keep them as is?
          // If we want "reset" to mean "restore factory defaults", we might clear tiles.
          // But usually users just want to fix the clock position.
          // Let's preserve tile layouts but maybe ensure they are visible?
          Object.keys(currentLayout).forEach(key => {
              if (key.startsWith('tile_')) {
                  newLayout[key] = currentLayout[key];
              }
          });

          return { layout: newLayout };
      }),

      customWidgets: [],
      addCustomWidget: (widget) => set((state) => {
          const widgetLayoutId = `widget_${widget.id}`;
          return {
              customWidgets: [...state.customWidgets, widget],
              layout: {
                  ...state.layout,
                  [widgetLayoutId]: { id: widgetLayoutId, x: 0, y: 0, w: 200, h: 150, visible: true }
              }
          };
      }),

      isNavBarVisible: true,
      toggleNavBar: () => set((state) => ({ isNavBarVisible: !state.isNavBarVisible })),

      showBookmarksOnStartup: false,
      toggleShowBookmarksOnStartup: () => set((state) => ({ showBookmarksOnStartup: !state.showBookmarksOnStartup })),

      bookmarkIconSize: 'medium',
      setBookmarkIconSize: (size) => set({ bookmarkIconSize: size }),

      navBarConfig: { position: 'top', style: 'glass' },
      setNavBarConfig: (config) => set((state) => ({ navBarConfig: { ...state.navBarConfig, ...config } })),

      birthday: null,
      setBirthday: (date) => set({ birthday: date }),
      isBirthdayMode: false,
      setIsBirthdayMode: (mode) => set({ isBirthdayMode: mode }),
      generatedBirthdayImage: null,
      setGeneratedBirthdayImage: (url) => set({ generatedBirthdayImage: url }),
      lastGreetingDate: null,
      setLastGreetingDate: (date) => set({ lastGreetingDate: date }),
      preBirthdayBackground: null,
      setPreBirthdayBackground: (bg) => set({ preBirthdayBackground: bg }),

      aiConfig: {
        provider: 'deepseek',
        apiEndpoint: 'https://api.deepseek.com/v1/chat/completions',
        apiKey: '',
        model: 'deepseek-chat',
        temperature: 0.7,
        systemPrompt: '',
        maxTokens: 2000,
        availableModels: [],
      },
      setAiConfig: (config) => {
        set((state) => {
          const newConfig = { ...state.aiConfig, ...config };
          if (typeof chrome !== 'undefined' && (chrome as any).storage?.local) {
            (chrome as any).storage.local.set({ aiConfig: newConfig });
          }
          return { aiConfig: newConfig };
        });
      },

      floatingBallEnabled: true,
      setFloatingBallEnabled: (enabled) => {
        set({ floatingBallEnabled: enabled });
        if (typeof chrome !== 'undefined' && (chrome as any).storage?.local) {
          (chrome as any).storage.local.set({ floatingBallEnabled: enabled });
        }
      },

      updateCustomWidget: (id, updates) => set((state) => ({
          customWidgets: state.customWidgets.map(w => 
              w.id === id ? { ...w, ...updates, updatedAt: Date.now() } : w
          )
      })),
      removeCustomWidget: (id) => set((state) => {
          const newLayout = { ...state.layout };
          delete newLayout[`widget_${id}`];
          return {
              customWidgets: state.customWidgets.filter(w => w.id !== id),
              layout: newLayout
          };
      }),

      exportLayout: () => {
          const state = get();
          const keyMap: Record<string, string> = {
              clock: 'c', search: 's', shortcuts: 'h', mediaPlayer: 'm',
              weather: 'w', quote: 'q', date: 'd', tiles: 't',
              calendar: 'a', pomodoro: 'p', memo: 'e', todo: 'o',
              devUtils: 'u', focusSounds: 'f', deepBreath: 'b'
          };
          const compact: Record<string, string> = {};
          Object.entries(state.layout).forEach(([k, v]) => {
              const key = keyMap[k] || k;
              compact[key] = `${v.x},${v.y},${v.w},${v.h},${v.visible ? 1 : 0}`;
          });
          
          const tilesCompact = state.tiles.map(t => 
              `${t.id}|${t.title || ''}|${t.url}|${t.color.replace('bg-', '')}|${t.icon}`
          ).join(';');
          
          const widgetsCompact = state.customWidgets.map(w => 
              btoa(unescape(encodeURIComponent(JSON.stringify({
                  id: w.id, name: w.name, html: w.html, css: w.css, js: w.js
              }))))
          ).join(';');
          
          const parts = [
              '3',
              state.searchEngine[0],
              state.showSeconds ? '1' : '0',
              Object.entries(compact).map(([k, v]) => `${k}:${v}`).join('|'),
              tilesCompact,
              widgetsCompact
          ];
          
          const data = parts.join('~');
          const compressed = btoa(unescape(encodeURIComponent(data)))
              .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
          return `ZEN${compressed}`;
      },
      importLayout: (code: string) => {
          try {
              if (code.startsWith('ZEN://')) {
                  const base64 = code.replace('ZEN://', '');
                  const json = decodeURIComponent(escape(atob(base64)));
                  const data = JSON.parse(json);
                  if (data.v !== 1 || !data.l) return false;
                  const engines: Record<string, SearchEngine> = { g: 'google', b: 'bing', a: 'baidu' };
                  const layout: Record<string, LayoutItem> = {};
                  Object.entries(data.l).forEach(([k, v]) => {
                      const arr = v as number[];
                      layout[k] = { id: k, x: arr[0], y: arr[1], w: arr[2], h: arr[3], visible: arr[4] === 1 };
                  });
                  set({
                      layout: layout as Record<string, LayoutItem>,
                      searchEngine: engines[data.e] || 'google',
                      showSeconds: data.s === 1,
                      tiles: data.t || []
                  });
                  return true;
              }
              
              if (!code.startsWith('ZEN')) return false;
              const compressed = code.replace('ZEN', '');
              const padded = compressed.replace(/-/g, '+').replace(/_/g, '/');
              const data = decodeURIComponent(escape(atob(padded)));
              const parts = data.split('~');
              const version = parts[0];
              if (version !== '2' && version !== '3') return false;
              
              const keyMap: Record<string, string> = {
                  c: 'clock', s: 'search', h: 'shortcuts', m: 'mediaPlayer',
                  w: 'weather', q: 'quote', d: 'date', t: 'tiles',
                  a: 'calendar', p: 'pomodoro', e: 'memo', o: 'todo',
                  u: 'devUtils', f: 'focusSounds', b: 'deepBreath'
              };
              const engines: Record<string, SearchEngine> = { g: 'google', b: 'bing', a: 'baidu' };
              
              const layout: Record<string, LayoutItem> = {};
              parts[3].split('|').forEach(item => {
                  const [key, vals] = item.split(':');
                  const [x, y, w, h, v] = vals.split(',').map(Number);
                  const fullKey = keyMap[key] || key;
                  layout[fullKey] = { id: fullKey, x, y, w, h, visible: v === 1 };
              });
              
              const tiles: Tile[] = parts[4] ? parts[4].split(';').filter(Boolean).map(t => {
                  const [id, title, url, color, icon] = t.split('|');
                  return { id, title: title || undefined, url, color: `bg-${color}`, icon };
              }) : [];
              
              const customWidgets: CustomWidget[] = (version === '3' && parts[5]) 
                  ? parts[5].split(';').filter(Boolean).map(w => {
                      const parsed = JSON.parse(decodeURIComponent(escape(atob(w))));
                      return { ...parsed, createdAt: Date.now(), updatedAt: Date.now() };
                  }) : [];
              
              set({
                  layout,
                  searchEngine: engines[parts[1]] || 'google',
                  showSeconds: parts[2] === '1',
                  tiles,
                  customWidgets
              });
              return true;
          } catch {
              return false;
          }
      }
    }),
    {
      name: 'zen-newtab-storage',
      partialize: (state) => ({ 
        searchEngine: state.searchEngine,
        backgroundType: state.backgroundType,
        backgroundImage: state.backgroundImage,
        backgroundImageSource: state.backgroundImageSource,
        imageTimestamp: state.imageTimestamp,
        showSeconds: state.showSeconds,
        shortcuts: state.shortcuts,
        tiles: state.tiles,
        layout: state.layout,
        customWidgets: state.customWidgets,
        isNavBarVisible: state.isNavBarVisible,
        showBookmarksOnStartup: state.showBookmarksOnStartup,
        bookmarkIconSize: state.bookmarkIconSize,
        navBarConfig: state.navBarConfig,
        birthday: state.birthday,
        lastGreetingDate: state.lastGreetingDate,
        generatedBirthdayImage: state.generatedBirthdayImage,
        aiConfig: state.aiConfig,
        floatingBallEnabled: state.floatingBallEnabled
      }),
    }
  )
);
