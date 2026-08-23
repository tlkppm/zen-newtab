import { useState, useEffect } from 'react';
import { Clock, CalendarDays, Calendar, Search, Star, Cloud, Quote, CheckSquare, StickyNote, Timer, Music, Code, Scaling, Eye, EyeOff, Move, Plus, Grid, Settings, RotateCcw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../store/useStore';

const WIDGET_TOGGLES: { key: string; label: string; icon: LucideIcon }[] = [
    { key: 'clock', label: '时钟', icon: Clock },
    { key: 'date', label: '日期', icon: CalendarDays },
    { key: 'calendar', label: '日历', icon: Calendar },
    { key: 'search', label: '搜索', icon: Search },
    { key: 'shortcuts', label: '收藏', icon: Star },
    { key: 'weather', label: '天气', icon: Cloud },
    { key: 'quote', label: '语录', icon: Quote },
    { key: 'todo', label: '待办', icon: CheckSquare },
    { key: 'memo', label: '便签', icon: StickyNote },
    { key: 'pomodoro', label: '番茄', icon: Timer },
    { key: 'mediaPlayer', label: '音乐', icon: Music },
    { key: 'devUtils', label: '工具', icon: Code },
    { key: 'focusSounds', label: '白噪音', icon: Cloud },
    { key: 'deepBreath', label: '深呼吸', icon: Scaling },
];

export const ContextMenu = ({
    isEditingLayout,
    onToggleEditLayout,
    onOpenTileEditor,
    onOpenPhotoGrid,
    onOpenWidgetEditor,
    onOpenSettings
}: {
    isEditingLayout: boolean;
    onToggleEditLayout: () => void;
    onOpenTileEditor: () => void;
    onOpenPhotoGrid: () => void;
    onOpenWidgetEditor: () => void;
    onOpenSettings: () => void;
}) => {
    const { layout, updateLayout, isNavBarVisible, toggleNavBar, resetLayout } = useStore();

    // Context Menu State
    const [contextMenu, setContextMenu] = useState<{x: number, y: number} | null>(null);

    // Context Menu Handler
    useEffect(() => {
        const handleContextMenu = (e: MouseEvent) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY });
        };
        const handleClick = () => setContextMenu(null);
        
        window.addEventListener('contextmenu', handleContextMenu);
        window.addEventListener('click', handleClick);
        return () => {
            window.removeEventListener('contextmenu', handleContextMenu);
            window.removeEventListener('click', handleClick);
        };
    }, []);

    const toggleVisibility = (id: string) => {
        updateLayout(id, { visible: !(layout[id]?.visible ?? false) });
    };

    if (!contextMenu) return null;

    return (
        <div 
            style={{ top: contextMenu.y, left: contextMenu.x }}
            className="fixed bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl py-2 z-[9999] min-w-[220px] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="px-2 pb-2">
                <div className="grid grid-cols-4 gap-1">
                    {WIDGET_TOGGLES.map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            onClick={() => { toggleVisibility(key); }}
                            className={`flex flex-col items-center gap-1.5 p-2 rounded-xl text-xs transition-all ${
                                layout[key]?.visible 
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                                    : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
                            }`}
                            title={label}
                        >
                            <span className="opacity-90"><Icon size={18} /></span>
                            <span className="truncate w-full text-center text-[10px] font-medium opacity-80">{label}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="border-t border-white/10 my-1" />

            <button 
                onClick={() => { toggleNavBar(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                {isNavBarVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                {isNavBarVisible ? '隐藏菜单栏' : '显示菜单栏'}
            </button>

            <button 
                onClick={() => { onToggleEditLayout(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                <Move size={14} />
                {isEditingLayout ? '退出编辑' : '编辑布局'}
            </button>

            <div className="border-t border-white/10 my-1" />

            <button 
                onClick={() => { onOpenTileEditor(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                <Plus size={14} />
                添加磁贴
            </button>
            <button 
                onClick={() => { onOpenPhotoGrid(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                <Grid size={14} />
                图片拼图
            </button>
            <button 
                onClick={() => { onOpenWidgetEditor(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                <Code size={14} />
                自定义组件
            </button>

            <div className="border-t border-white/10 my-1" />

            <button 
                onClick={() => { onOpenSettings(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                <Settings size={14} />
                页面设置
            </button>
            <button 
                onClick={() => { resetLayout(); setContextMenu(null); }}
                className="w-full text-left px-3 py-1.5 text-sm text-zinc-300 hover:bg-white/5 flex items-center gap-2"
            >
                <RotateCcw size={14} />
                重置布局
            </button>
        </div>
    );
};