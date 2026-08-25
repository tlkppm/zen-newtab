import { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, Flag } from 'lucide-react';

export const Stopwatch = () => {
    const [elapsed, setElapsed] = useState(0);
    const [running, setRunning] = useState(false);
    const [laps, setLaps] = useState<number[]>([]);
    const startRef = useRef(0);
    const baseRef = useRef(0);

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => {
            setElapsed(baseRef.current + (Date.now() - startRef.current));
        }, 33);
        return () => clearInterval(timer);
    }, [running]);

    const toggle = () => {
        if (running) {
            baseRef.current = baseRef.current + (Date.now() - startRef.current);
            setRunning(false);
        } else {
            startRef.current = Date.now();
            setRunning(true);
        }
    };

    const reset = () => {
        setRunning(false);
        baseRef.current = 0;
        setElapsed(0);
        setLaps([]);
    };

    const addLap = () => {
        if (running) setLaps(prev => [elapsed, ...prev].slice(0, 5));
    };

    const format = (ms: number) => {
        const m = Math.floor(ms / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        const cs = Math.floor((ms % 1000) / 10);
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
    };

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 opacity-80">
                <Timer size={16} />
                <span className="font-medium text-sm">秒表</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center">
                <div className="text-3xl font-mono font-light tabular-nums">{format(elapsed)}</div>
                <div className="flex gap-2 mt-3">
                    <button onClick={toggle} className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                        {running ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button onClick={addLap} className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-30" disabled={!running}>
                        <Flag size={14} />
                    </button>
                    <button onClick={reset} className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                        <RotateCcw size={14} />
                    </button>
                </div>
            </div>
            {laps.length > 0 && (
                <div className="max-h-16 overflow-y-auto custom-scrollbar text-[10px] font-mono opacity-50 space-y-0.5">
                    {laps.map((lap, i) => (
                        <div key={i} className="flex justify-between">
                            <span>计次 {laps.length - i}</span>
                            <span>{format(lap)}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};