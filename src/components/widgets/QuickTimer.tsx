import { useState, useEffect, useRef } from 'react';
import { Hourglass, Play, Square } from 'lucide-react';
import { playBeep } from '../../lib/utils';

const PRESETS = [1, 5, 10, 25];

export const QuickTimer = () => {
    const [remaining, setRemaining] = useState(0);
    const [running, setRunning] = useState(false);
    const [finished, setFinished] = useState(false);
    const endRef = useRef(0);

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => {
            const left = Math.max(0, endRef.current - Date.now());
            setRemaining(left);
            if (left <= 0) {
                setRunning(false);
                setFinished(true);
                playBeep(880, 300);
                setTimeout(() => playBeep(1174, 400), 350);
            }
        }, 200);
        return () => clearInterval(timer);
    }, [running]);

    const start = (minutes: number) => {
        endRef.current = Date.now() + minutes * 60000;
        setRemaining(minutes * 60000);
        setFinished(false);
        setRunning(true);
    };

    const stop = () => {
        setRunning(false);
        setRemaining(0);
        setFinished(false);
    };

    const format = (ms: number) => {
        const m = Math.floor(ms / 60000);
        const s = Math.ceil((ms % 60000) / 1000) % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 opacity-80">
                <Hourglass size={16} />
                <span className="font-medium text-sm">计时器</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-3">
                {running ? (
                    <>
                        <div className="text-3xl font-mono font-light tabular-nums">{format(remaining)}</div>
                        <button onClick={stop} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs transition-colors">
                            <Square size={12} />
                            停止
                        </button>
                    </>
                ) : (
                    <>
                        {finished && <div className="text-sm text-blue-400 animate-pulse">时间到</div>}
                        <div className="grid grid-cols-2 gap-2">
                            {PRESETS.map(min => (
                                <button
                                    key={min}
                                    onClick={() => start(min)}
                                    className="flex items-center justify-center gap-1 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm transition-colors"
                                >
                                    <Play size={11} />
                                    {min} 分
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};