import { useEffect, useRef } from 'react';
import { Home, Book, History, Terminal, Puzzle, Bot, Info } from 'lucide-react';
import { useStore } from '../store/useStore';

export type ViewMode = 'home' | 'bookmarks' | 'history' | 'devtools' | 'extensions' | 'about' | 'ai-chat';

export const NavBar = ({
    viewMode,
    setViewMode,
    isEditingLayout
}: {
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
    isEditingLayout: boolean;
}) => {
    const { isNavBarVisible, navBarConfig, setNavBarConfig } = useStore();

    // Navbar Drag Logic
    const navRef = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!isEditingLayout || navBarConfig.position !== 'floating') return;
        const el = navRef.current;
        if (!el) return;

        let isDragging = false;
        let startX = 0, startY = 0;
        const initX = navBarConfig.x || 100;
        const initY = navBarConfig.y || 100;

        const handleDown = (e: MouseEvent) => {
            if ((e.target as HTMLElement).closest('button')) return;
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            el.style.cursor = 'grabbing';
        };

        const handleMove = (e: MouseEvent) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            el.style.transform = `translate(${initX + dx}px, ${initY + dy}px)`;
        };

        const handleUp = (e: MouseEvent) => {
            if (!isDragging) return;
            isDragging = false;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            setNavBarConfig({ x: initX + dx, y: initY + dy });
            el.style.cursor = 'grab';
        };

        el.addEventListener('mousedown', handleDown);
        window.addEventListener('mousemove', handleMove);
        window.addEventListener('mouseup', handleUp);
        return () => {
            el.removeEventListener('mousedown', handleDown);
            window.removeEventListener('mousemove', handleMove);
            window.removeEventListener('mouseup', handleUp);
        };
    }, [isEditingLayout, navBarConfig, setNavBarConfig]);

    // Navbar Style Classes
    const getNavStyle = () => {
        const base = "flex items-center gap-1 p-1 rounded-full transition-all duration-300";
        switch (navBarConfig.style) {
            case 'solid': return `${base} bg-zinc-900 border border-zinc-800`;
            case 'transparent': return `${base} bg-transparent`;
            default: return `${base} bg-black/20 backdrop-blur-md border border-white/10`;
        }
    };

    const getNavPosition = () => {
        if (navBarConfig.position === 'floating') {
            return { 
                position: 'fixed' as const, 
                left: 0, 
                top: 0, 
                transform: `translate(${navBarConfig.x || 100}px, ${navBarConfig.y || 100}px)` 
            };
        }
        if (navBarConfig.position === 'bottom') {
            return { position: 'absolute' as const, bottom: 0, left: 0, right: 0, padding: '1.5rem', display: 'flex', justifyContent: 'center' };
        }
        return { position: 'absolute' as const, top: 0, left: 0, right: 0, padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' };
    };

    return (
        <nav 
            ref={navRef}
            style={getNavPosition()}
            className={`z-50 transition-all duration-300 ${isEditingLayout || !isNavBarVisible ? (isEditingLayout ? 'visible opacity-100 cursor-move' : 'opacity-0 -translate-y-4 pointer-events-none invisible') : 'opacity-100 translate-y-0 visible'}`}
        >
            {/* Left: View Switcher */}
            <div className="flex flex-col gap-4 pointer-events-auto">
                <div className={getNavStyle()}>
                    <button 
                      onClick={() => setViewMode('home')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'home' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="主页"
                    >
                        <Home size={20} />
                    </button>
                    <button 
                      onClick={() => setViewMode('bookmarks')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'bookmarks' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="收藏夹"
                    >
                        <Book size={20} />
                    </button>
                    <button 
                      onClick={() => setViewMode('history')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'history' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="历史记录"
                    >
                        <History size={20} />
                    </button>
                    <button 
                      onClick={() => setViewMode('devtools')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'devtools' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="开发者工具"
                    >
                        <Terminal size={20} />
                    </button>
                    <button 
                      onClick={() => setViewMode('extensions')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'extensions' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="扩展程序管理"
                    >
                        <Puzzle size={20} />
                    </button>
                    <button 
                      onClick={() => setViewMode('ai-chat')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'ai-chat' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="AI 助手"
                      data-ai-entry
                    >
                        <Bot size={20} />
                    </button>
                    <button 
                      onClick={() => setViewMode('about')}
                      className={`p-2 rounded-full transition-all ${viewMode === 'about' ? 'bg-white text-black shadow-lg' : 'text-white/60 hover:text-white hover:bg-white/10'}`}
                      title="关于"
                    >
                        <Info size={20} />
                    </button>
                </div>
            </div>
        </nav>
    );
};