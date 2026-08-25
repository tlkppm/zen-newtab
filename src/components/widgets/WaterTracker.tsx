import { useState, useEffect } from 'react';
import { GlassWater, Minus, Plus } from 'lucide-react';
import dayjs from 'dayjs';

interface WaterState {
    date: string;
    count: number;
}

const GOAL = 8;

export const WaterTracker = () => {
    const [state, setState] = useState<WaterState>(() => {
        const saved = localStorage.getItem('zen-water');
        const today = dayjs().format('YYYY-MM-DD');
        if (saved) {
            const parsed: WaterState = JSON.parse(saved);
            if (parsed.date === today) return parsed;
        }
        return { date: today, count: 0 };
    });

    useEffect(() => {
        localStorage.setItem('zen-water', JSON.stringify(state));
    }, [state]);

    useEffect(() => {
        const timer = setInterval(() => {
            const today = dayjs().format('YYYY-MM-DD');
            setState(prev => (prev.date === today ? prev : { date: today, count: 0 }));
        }, 60000);
        return () => clearInterval(timer);
    }, []);

    const update = (delta: number) => {
        setState(prev => ({ ...prev, count: Math.max(0, Math.min(GOAL + 4, prev.count + delta)) }));
    };

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 opacity-80">
                <GlassWater size={16} />
                <span className="font-medium text-sm">喝水打卡</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
                <div className="flex flex-wrap justify-center gap-1 max-w-[150px]">
                    {Array.from({ length: GOAL }).map((_, i) => (
                        <GlassWater
                            key={i}
                            size={20}
                            className={`transition-all ${i < state.count ? 'text-blue-400' : 'text-white/15'}`}
                        />
                    ))}
                </div>
                <div className="text-xs opacity-60">{state.count} / {GOAL} 杯</div>
                <div className="flex gap-2">
                    <button onClick={() => update(-1)} className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                        <Minus size={13} />
                    </button>
                    <button onClick={() => update(1)} className="px-4 rounded-full bg-blue-600 hover:bg-blue-500 transition-colors">
                        <Plus size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
};