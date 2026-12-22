import { useState, useEffect, useCallback } from 'react';
import { History, Terminal, RotateCcw } from 'lucide-react';
import { useStore } from './store/useStore';
import { Background } from './components/Background';
import { Clock, DateWidget } from './components/Clock';
import { Search } from './components/Search';
import { Bookmarks } from './components/Bookmarks';
import { HistoryViewer } from './components/HistoryViewer';
import { DevTools } from './components/DevTools';
import { MediaPlayer } from './components/MediaPlayer';
import { AboutPage } from './components/AboutPage';
import { ExtensionsViewer } from './components/ExtensionsViewer';
import { Weather } from './components/Weather';
import { Quote } from './components/Quote';
import { TodoList } from './components/TodoList';
import { Memo } from './components/Memo';
import { CalendarWidget } from './components/CalendarWidget';
import { Pomodoro } from './components/Pomodoro';
import { DevUtils } from './components/DevUtils';
import { FocusSounds } from './components/FocusSounds';
import { DeepBreath } from './components/DeepBreath';
import { SingleTile, TileEditor } from './components/Tiles';
import { PhotoGridGenerator } from './components/PhotoGridGenerator';
import { UpdateNotification } from './components/UpdateNotification';
import { WidgetEditor, CustomWidgetRenderer } from './components/WidgetEditor';
import { ToastContainer } from './components/Toast';
import { SettingsModal } from './components/SettingsModal';
import { BirthdaySetupModal } from './components/BirthdaySetupModal';
import { BirthdayGreeting } from './components/BirthdayGreeting';
import { AIChat } from './components/AIChat';
import dayjs from 'dayjs';
import { ResizableDraggable } from './components/ResizableDraggable';
import { AlignmentGuides } from './components/AlignmentGuides';
import { useAlignmentGuides } from './hooks/useAlignmentGuides';
import { NavBar, ViewMode } from './components/NavBar';
import { ContextMenu } from './components/ContextMenu';
import { ClipboardImportPrompt } from './components/ClipboardImportPrompt';
import { useBirthdayMode } from './hooks/useBirthdayMode';
import { useClipboardShareCode } from './hooks/useClipboardShareCode';
import { AnalogClock } from './components/widgets/AnalogClock';
import { WorldClock } from './components/widgets/WorldClock';
import { CountdownDay } from './components/widgets/CountdownDay';
import { DaysCounter } from './components/widgets/DaysCounter';
import { Stopwatch } from './components/widgets/Stopwatch';
import { QuickTimer } from './components/widgets/QuickTimer';
import { TimeProgress } from './components/widgets/TimeProgress';
import { Calculator } from './components/widgets/Calculator';
import { UnitConverter } from './components/widgets/UnitConverter';
import { PasswordGenerator } from './components/widgets/PasswordGenerator';
import { ColorTool } from './components/widgets/ColorTool';
import { TextCounter } from './components/widgets/TextCounter';
import { RandomPicker } from './components/widgets/RandomPicker';
import { DiceRoller } from './components/widgets/DiceRoller';
import { Affirmation } from './components/widgets/Affirmation';
import { MoonPhase } from './components/widgets/MoonPhase';
import { HabitTracker } from './components/widgets/HabitTracker';
import { WaterTracker } from './components/widgets/WaterTracker';
import { EyeRest } from './components/widgets/EyeRest';
import { LunarAlmanac } from './components/widgets/LunarAlmanac';

const HOME_WIDGETS: {
    id: string;
    defaults: { x: number; y: number; w: number; h: number; visible: boolean };
    render: (isEditing: boolean) => React.ReactNode;
}[] = [
    { id: 'clock', defaults: { x: 0, y: -80, w: 600, h: 200, visible: true }, render: () => <Clock /> },
    { id: 'date', defaults: { x: 0, y: -20, w: 400, h: 50, visible: false }, render: () => <DateWidget /> },
    { id: 'calendar', defaults: { x: 400, y: -100, w: 360, h: 340, visible: false }, render: () => <CalendarWidget /> },
    { id: 'search', defaults: { x: 0, y: 50, w: 500, h: 50, visible: true }, render: () => <Search /> },
    { id: 'shortcuts', defaults: { x: 0, y: 200, w: 800, h: 400, visible: false }, render: () => <Bookmarks /> },
    { id: 'mediaPlayer', defaults: { x: 300, y: 200, w: 300, h: 100, visible: true }, render: (isEditing) => <MediaPlayer showPlaceholder={isEditing} /> },
    { id: 'weather', defaults: { x: 300, y: -200, w: 250, h: 120, visible: false }, render: () => <Weather /> },
    { id: 'quote', defaults: { x: -300, y: 200, w: 300, h: 100, visible: false }, render: () => <Quote /> },
    { id: 'todo', defaults: { x: -400, y: 0, w: 300, h: 400, visible: false }, render: () => <TodoList /> },
    { id: 'memo', defaults: { x: 400, y: 0, w: 300, h: 300, visible: false }, render: () => <Memo /> },
    { id: 'pomodoro', defaults: { x: 0, y: 200, w: 300, h: 320, visible: false }, render: () => <Pomodoro /> },
    { id: 'devUtils', defaults: { x: -300, y: -200, w: 300, h: 300, visible: false }, render: () => <DevUtils /> },
    { id: 'focusSounds', defaults: { x: 300, y: 200, w: 280, h: 240, visible: false }, render: () => <FocusSounds /> },
    { id: 'deepBreath', defaults: { x: 0, y: 0, w: 300, h: 300, visible: false }, render: () => <DeepBreath /> },
    { id: 'analogClock', defaults: { x: -450, y: -250, w: 200, h: 200, visible: false }, render: () => <AnalogClock /> },
    { id: 'worldClock', defaults: { x: 450, y: -250, w: 260, h: 220, visible: false }, render: () => <WorldClock /> },
    { id: 'countdownDay', defaults: { x: -450, y: 40, w: 220, h: 170, visible: false }, render: () => <CountdownDay /> },
    { id: 'daysCounter', defaults: { x: 450, y: 40, w: 220, h: 170, visible: false }, render: () => <DaysCounter /> },
    { id: 'stopwatch', defaults: { x: -180, y: -260, w: 240, h: 210, visible: false }, render: () => <Stopwatch /> },
    { id: 'quickTimer', defaults: { x: 180, y: -260, w: 240, h: 200, visible: false }, render: () => <QuickTimer /> },
    { id: 'timeProgress', defaults: { x: 0, y: -280, w: 300, h: 190, visible: false }, render: () => <TimeProgress /> },
    { id: 'calculator', defaults: { x: -520, y: 0, w: 230, h: 300, visible: false }, render: () => <Calculator /> },
    { id: 'unitConverter', defaults: { x: 520, y: 0, w: 260, h: 250, visible: false }, render: () => <UnitConverter /> },
    { id: 'passwordGen', defaults: { x: -250, y: 260, w: 270, h: 220, visible: false }, render: () => <PasswordGenerator /> },
    { id: 'colorTool', defaults: { x: 250, y: 260, w: 250, h: 230, visible: false }, render: () => <ColorTool /> },
    { id: 'textCounter', defaults: { x: 0, y: 320, w: 300, h: 230, visible: false }, render: () => <TextCounter /> },
    { id: 'randomPicker', defaults: { x: -520, y: 280, w: 240, h: 260, visible: false }, render: () => <RandomPicker /> },
    { id: 'diceRoller', defaults: { x: 520, y: 280, w: 220, h: 170, visible: false }, render: () => <DiceRoller /> },
    { id: 'affirmation', defaults: { x: 0, y: -140, w: 320, h: 140, visible: false }, render: () => <Affirmation /> },
    { id: 'moonPhase', defaults: { x: -160, y: 110, w: 190, h: 200, visible: false }, render: () => <MoonPhase /> },
    { id: 'habitTracker', defaults: { x: 160, y: 110, w: 300, h: 250, visible: false }, render: () => <HabitTracker /> },
    { id: 'waterTracker', defaults: { x: -350, y: -110, w: 220, h: 190, visible: false }, render: () => <WaterTracker /> },
    { id: 'eyeRest', defaults: { x: 350, y: -110, w: 220, h: 190, visible: false }, render: () => <EyeRest /> },
    { id: 'lunarAlmanac', defaults: { x: 0, y: 130, w: 280, h: 250, visible: false }, render: () => <LunarAlmanac /> },
];

function App() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('home');
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [showBirthdayGreeting, setShowBirthdayGreeting] = useState(false);
  const [isBirthdayPreview, setIsBirthdayPreview] = useState(false);
  
  const { 
    layout,
    updateLayout,
    resetLayout,
    tiles,
    addTile,
    customWidgets,
    showBookmarksOnStartup,
    setLastGreetingDate,
    aiConfig,
    floatingBallEnabled
  } = useStore();

  useEffect(() => {
    if (typeof chrome !== 'undefined' && (chrome as any).storage?.local) {
      (chrome as any).storage.local.set({ aiConfig, floatingBallEnabled });
    }
  }, [aiConfig, floatingBallEnabled]);
  
  // Initialize view mode based on settings
  useEffect(() => {
    // Self-healing: Ensure clock is visible and has a valid position
    if (!layout.clock || !layout.clock.visible) {
        // Force reset clock visibility and position if missing
        updateLayout('clock', { visible: true, x: 0, y: -100, w: 600, h: 200 });
    }

    if (showBookmarksOnStartup) {
      setViewMode('bookmarks');
    }
  }, []);

  const handleAutoShowBirthday = useCallback(() => {
    setIsBirthdayPreview(false);
    setShowBirthdayGreeting(true);
  }, []);

  useBirthdayMode(handleAutoShowBirthday);

  const [isTileEditorOpen, setIsTileEditorOpen] = useState(false);
  const [isPhotoGridOpen, setIsPhotoGridOpen] = useState(false);
  const [isWidgetEditorOpen, setIsWidgetEditorOpen] = useState(false);

  const { clipboardShareCode, handleClipboardImport, dismissClipboardPrompt } = useClipboardShareCode();

  // Drag state for alignment guides
  const { alignmentGuides, getAllBounds, handleDragState } = useAlignmentGuides(layout);

  const handleUpdate = useCallback((id: string, updates: { x?: number, y?: number, w?: number, h?: number }) => {
      updateLayout(id, updates);
  }, [updateLayout]);

  // Listen for download completion and show notification
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.downloads) {
      const handleDownloadChanged = (delta: { id: number; state?: { current?: string } }) => {
        if (delta.state?.current === 'complete') {
          chrome.downloads.search({ id: delta.id }, (results) => {
            if (results && results.length > 0) {
              const item = results[0];
              const filename = item.filename.split(/[/\\]/).pop() || 'Unknown file';
              
              if (chrome.notifications) {
                chrome.notifications.create(`download-${delta.id}`, {
                  type: 'basic',
                  iconUrl: '/icon48.png',
                  title: '下载完成',
                  message: filename,
                  priority: 1
                });
              }
            }
          });
        }
      };
      
      chrome.downloads.onChanged.addListener(handleDownloadChanged);
      return () => {
        // Cleanup not strictly needed for extension lifecycle but good practice
      };
    }
  }, []);

  return (
    <div className="relative h-screen w-screen flex flex-col overflow-hidden">
      <Background />
      
      {/* Edit Mode Overlay/Hint */}
      {isEditingLayout && (
          <>
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg z-[100] flex items-center gap-2 animate-bounce-in">
                  <span>布局编辑模式</span>
                  <div className="h-4 w-px bg-white/30"></div>
                  <button onClick={resetLayout} className="hover:text-blue-200" title="重置布局"><RotateCcw size={16}/></button>
                  <button onClick={() => setIsEditingLayout(false)} className="hover:text-blue-200 font-bold ml-2">完成</button>
              </div>
              
              {/* Dynamic Alignment Guide Lines */}
              <AlignmentGuides guides={alignmentGuides} />
          </>
      )}

      {/* Top Navigation Bar */}
      <NavBar viewMode={viewMode} setViewMode={setViewMode} isEditingLayout={isEditingLayout} />

      {/* Context Menu */}
      <ContextMenu
        isEditingLayout={isEditingLayout}
        onToggleEditLayout={() => setIsEditingLayout(!isEditingLayout)}
        onOpenTileEditor={() => setIsTileEditorOpen(true)}
        onOpenPhotoGrid={() => setIsPhotoGridOpen(true)}
        onOpenWidgetEditor={() => setIsWidgetEditorOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-screen p-4 md:p-8 transition-all duration-500 overflow-hidden">
        
        {/* Home View */}
        <div className={`absolute inset-0 flex items-center justify-center transition-all duration-500 transform ${viewMode === 'home' ? 'opacity-100 visible' : 'opacity-0 pointer-events-none invisible'}`}>
             <div className="relative w-full h-full flex items-center justify-center">
                 {HOME_WIDGETS.map(({ id, defaults, render }) => {
                     const item = layout[id];
                     return (
                         <ResizableDraggable
                            key={id}
                            id={id}
                            x={item?.x ?? defaults.x}
                            y={item?.y ?? defaults.y}
                            w={item?.w ?? defaults.w}
                            h={item?.h ?? defaults.h}
                            onUpdate={handleUpdate}
                            isEditing={isEditingLayout}
                            visible={item?.visible ?? defaults.visible}
                            onDragState={handleDragState}
                            allBounds={getAllBounds()}
                         >
                             {render(isEditingLayout)}
                         </ResizableDraggable>
                     );
                 })}

                 {/* Individual Tiles */}
                 {tiles.map((tile) => {
                     const layoutId = `tile_${tile.id}`;
                     const tileLayout = layout[layoutId];
                     
                     // If no layout data exists yet (newly added), use defaults or don't render until updated
                     if (!tileLayout) return null;

                     return (
                         <ResizableDraggable
                            key={tile.id}
                            id={layoutId}
                            x={tileLayout.x}
                            y={tileLayout.y}
                            w={tileLayout.w}
                            h={tileLayout.h}
                            onUpdate={handleUpdate}
                            isEditing={isEditingLayout}
                            visible={tileLayout.visible}
                            onDragState={handleDragState}
                            allBounds={getAllBounds()}
                         >
                             <SingleTile tile={tile} isEditing={isEditingLayout} />
                         </ResizableDraggable>
                     );
                 })}

                 {/* Custom Widgets */}
                 {customWidgets.map(widget => {
                     const layoutId = `widget_${widget.id}`;
                     const widgetLayout = layout[layoutId];
                     if (!widgetLayout) return null;

                     return (
                         <ResizableDraggable
                            key={widget.id}
                            id={layoutId}
                            x={widgetLayout.x}
                            y={widgetLayout.y}
                            w={widgetLayout.w}
                            h={widgetLayout.h}
                            onUpdate={handleUpdate}
                            isEditing={isEditingLayout}
                            visible={widgetLayout.visible}
                            onDragState={handleDragState}
                            allBounds={getAllBounds()}
                         >
                             <div className="w-full h-full bg-black/20 backdrop-blur-md rounded-xl border border-white/10 overflow-hidden">
                                 <CustomWidgetRenderer widget={widget} />
                             </div>
                         </ResizableDraggable>
                     );
                 })}
             </div>
        </div>

        {/* Tile Editor Modal (for adding new tiles via context menu) */}
        <TileEditor 
            isOpen={isTileEditorOpen} 
            onClose={() => setIsTileEditorOpen(false)}
            onSave={(tile) => {
                addTile(tile);
            }}
        />

        {/* Photo Grid Generator Modal */}
        <PhotoGridGenerator
            isOpen={isPhotoGridOpen}
            onClose={() => setIsPhotoGridOpen(false)}
            onSave={(newTiles, rows, cols) => {
                newTiles.forEach((tile, index) => {
                    addTile(tile);
                    const row = Math.floor(index / cols);
                    const col = index % cols;
                    const tileSize = 120; // slightly larger
                    const startX = -((cols * tileSize) / 2) + (tileSize / 2);
                    const startY = -((rows * tileSize) / 2) + (tileSize / 2);
                    
                    const x = startX + (col * tileSize);
                    const y = startY + (row * tileSize);
                    
                    setTimeout(() => {
                        updateLayout(`tile_${tile.id}`, { x, y, w: tileSize, h: tileSize });
                    }, 0);
                });
            }}
        />

        {/* Widget Editor Modal */}
        {isWidgetEditorOpen && (
            <WidgetEditor onClose={() => setIsWidgetEditorOpen(false)} />
        )}

        {/* Bookmarks View */}
        <div className={`absolute inset-0 flex flex-col items-center pt-36 pb-10 transition-all duration-500 transform ${viewMode === 'bookmarks' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
             <div className="w-full max-w-6xl h-full overflow-y-auto custom-scrollbar px-4">
                 <Bookmarks />
             </div>
        </div>

        {/* History View */}
        <div className={`absolute inset-0 flex flex-col items-center pt-36 pb-10 transition-all duration-500 transform ${viewMode === 'history' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
             <div className="w-full max-w-4xl h-full bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-2xl overflow-hidden">
                 <div className="flex items-center gap-2 mb-6 text-white/80 border-b border-white/10 pb-4">
                     <History size={24} />
                     <h2 className="text-xl font-medium">历史记录</h2>
                 </div>
                 <HistoryViewer />
             </div>
        </div>

        {/* DevTools View */}
        <div className={`absolute inset-0 flex flex-col items-center pt-36 pb-10 transition-all duration-500 transform ${viewMode === 'devtools' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
             <div className="w-full max-w-5xl h-full bg-zinc-900/80 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-2xl overflow-hidden flex flex-col">
                 <div className="flex items-center gap-2 mb-4 text-white/80 border-b border-white/10 pb-4">
                     <Terminal size={24} />
                     <h2 className="text-xl font-medium">开发者工具箱</h2>
                 </div>
                 <div className="flex-1 min-h-0">
                    <DevTools />
                 </div>
             </div>
        </div>

        {/* Extensions View */}
        <div className={`absolute inset-0 flex flex-col items-center pt-36 pb-10 transition-all duration-500 transform ${viewMode === 'extensions' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
             <div className="w-full max-w-6xl h-full bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-2xl overflow-hidden">
                 <ExtensionsViewer />
             </div>
        </div>

        {/* About View */}
        <div className={`absolute inset-0 flex flex-col items-center pt-36 pb-10 transition-all duration-500 transform ${viewMode === 'about' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
             <div className="w-full max-w-4xl h-full bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6 shadow-2xl overflow-hidden">
                 <AboutPage />
             </div>
        </div>

        {/* AI Chat View */}
        <div className={`absolute inset-0 flex flex-col items-center pt-36 pb-10 transition-all duration-500 transform ${viewMode === 'ai-chat' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10 pointer-events-none'}`}>
             <AIChat />
        </div>

      </main>

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        onPreviewBirthday={() => {
          setIsBirthdayPreview(true);
          setShowBirthdayGreeting(true);
        }}
      />
      
      {/* Birthday */}
      <BirthdaySetupModal />
      {showBirthdayGreeting && (
        <BirthdayGreeting onDismiss={() => {
          setShowBirthdayGreeting(false);
          if (!isBirthdayPreview) {
            setLastGreetingDate(dayjs().format('YYYY-MM-DD'));
          }
          setIsBirthdayPreview(false);
        }} />
      )}

      {/* Update Notification */}
      <UpdateNotification />
      <ToastContainer />

      {/* 剪贴板分享码提示 */}
      {clipboardShareCode && (
        <ClipboardImportPrompt
          shareCode={clipboardShareCode}
          onImport={handleClipboardImport}
          onDismiss={dismissClipboardPrompt}
        />
      )}
    </div>
  );
}

export default App;
