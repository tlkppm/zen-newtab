import { useState, useEffect } from 'react';
import { Clock, CalendarDays, Calendar, Watch, Globe, CalendarClock, Milestone, TimerReset, Hourglass, Activity, Search, Star, CheckSquare, StickyNote, Timer, CalendarCheck2, Code, Calculator, ArrowLeftRight, KeyRound, Palette, Type, Cloud, Scaling, Eye, GlassWater, CloudSun, Quote, Music, ScrollText, Moon, Sparkles, Shuffle, Dice5, EyeOff, Move, Plus, Grid, Settings, RotateCcw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useStore } from '../store/useStore';

interface WidgetToggle {
    key: string;
    label: string;
    icon: LucideIcon;
}

const WIDGET_CATEGORIES: { name: string; items: WidgetToggle[] }[] = [
    {
        name: '时间',
        items: [
            { key: 'clock', label: '时钟', icon: Clock },
            { key: 'date', label: '日期', icon: CalendarDays },
            { key: 'calendar', label: '日历', icon: Calendar },
            { key: 'analogClock', label: '表盘', icon: Watch },
            { key: 'worldClock', label: '世界钟', icon: Globe },
            { key: 'countdownDay', label: '倒数日', icon: CalendarClock },
            { key: 'daysCounter', label: '纪念日', icon: Milestone },
            { key: 'stopwatch', label: '秒表', icon: TimerReset },
            { key: 'quickTimer', label: '计时器', icon: Hourglass },
            { key: 'timeProgress', label: '进度', icon: Activity }
        ]
    },
    {
        name: '效率',
        items: [
            { key: 'search', label: '搜索', icon: Search },
            { key: 'shortcuts', label: '收藏', icon: Star },
            { key: 'todo', label: '待办', icon: CheckSquare },
            { key: 'memo', label: '便签', icon: StickyNote },
            { key: 'pomodoro', label: '番茄', icon: Timer },
            { key: 'habitTracker', label: '打卡', icon: CalendarCheck2 }
        ]
    },
    {
        name: '工具',
        items: [
            { key: 'devUtils', label: '开发', icon: Code },
            { key: 'calculator', label: '计算器', icon: Calculator },
            { key: 'unitConverter', label: '换算', icon: ArrowLeftRight },
            { key: 'passwordGen', label: '密码', icon: KeyRound },
            { key: 'colorTool', label: '颜色', icon: Palette },
            { key: 'textCounter', label: '字数', icon: Type }
        ]
    },
    {
        name: '身心',
        items: [
            { key: 'focusSounds', label: '白噪音', icon: Cloud },
            { key: 'deepBreath', label: '深呼吸', icon: Scaling },
            { key: 'eyeRest', label: '护眼', icon: Eye },
            { key: 'waterTracker', label: '喝水', icon: GlassWater }
        ]
    },
    {
        name: '资讯',
        items: [
            { key: 'weather', label: '天气', icon: CloudSun },
            { key: 'quote', label: '语录', icon: Quote },
            { key: 'mediaPlayer', label: '音乐', icon: Music },
            { key: 'lunarAlmanac', label: '黄历', icon: ScrollText },
            { key: 'moonPhase', label: '月相', icon: Moon },
            { key: 'affirmation', label: '每日句', icon: Sparkles }
        ]
    },
    {
        name: '趣味',
        items: [
            { key: 'randomPicker', label: '决定', icon: Shuffle },
            { key: 'diceRoller', label: '骰子', icon: Dice5 }
        ]
    }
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

    const menuWidth = 316;
    const menuMaxHeight = 560;
    const left = Math.min(contextMenu.x, window.innerWidth - menuWidth - 8);
    const top = Math.min(contextMenu.y, window.innerHeight - menuMaxHeight - 8);

    return (
        <div 
            style={{ top: Math.max(8, top), left: Math.max(8, left), width: menuWidth }}
            className="fixed bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl py-2 z-[9999] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="px-2 pb-1 max-h-[300px] overflow-y-auto custom-scrollbar">
                {WIDGET_CATEGORIES.map(category => (
                    <div key={category.name} className="mb-1.5">
                        <div className="px-1 pb-1 text-[10px] text-zinc-500 tracking-widest">{category.name}</div>
                        <div className="grid grid-cols-5 gap-1">
                            {category.items.map(({ key, label, icon: Icon }) => (
                                <button
                                    key={key}
                                    onClick={() => { toggleVisibility(key); }}
                                    className={`flex flex-col items-center gap-1 py-1.5 rounded-lg text-xs transition-all ${
                                        layout[key]?.visible 
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                                            : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
                                    }`}
                                    title={label}
                                >
                                    <Icon size={15} className="opacity-90" />
                                    <span className="truncate w-full text-center text-[9px] font-medium opacity-80 px-0.5">{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            <div className="border-t border-white/10 my-1" />

            <div className="grid grid-cols-2 gap-x-1 px-1">
                <button 
                    onClick={() => { toggleNavBar(); setContextMenu(null); }}
                    className="text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    {isNavBarVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                    {isNavBarVisible ? '隐藏菜单栏' : '显示菜单栏'}
                </button>
                <button 
                    onClick={() => { onToggleEditLayout(); setContextMenu(null); }}
                    className="text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    <Move size={14} />
                    {isEditingLayout ? '退出编辑' : '编辑布局'}
                </button>
                <button 
                    onClick={() => { onOpenTileEditor(); setContextMenu(null); }}
                    className="text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    <Plus size={14} />
                    添加磁贴
                </button>
                <button 
                    onClick={() => { onOpenPhotoGrid(); setContextMenu(null); }}
                    className="text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    <Grid size={14} />
                    图片拼图
                </button>
                <button 
                    onClick={() => { onOpenWidgetEditor(); setContextMenu(null); }}
                    className="text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    <Code size={14} />
                    自定义组件
                </button>
                <button 
                    onClick={() => { onOpenSettings(); setContextMenu(null); }}
                    className="text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    <Settings size={14} />
                    页面设置
                </button>
            </div>

            <div className="border-t border-white/10 my-1" />

            <div className="px-1">
                <button 
                    onClick={() => { resetLayout(); setContextMenu(null); }}
                    className="w-full text-left px-2 py-1.5 text-sm text-zinc-300 hover:bg-white/5 rounded-lg flex items-center gap-2"
                >
                    <RotateCcw size={14} />
                    重置布局
                </button>
            </div>
        </div>
    );
};