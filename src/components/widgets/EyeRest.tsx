import { useState, useEffect, useRef } from 'react';
import { Eye, Play, Square } from 'lucide-react';
import { playBeep } from '../../lib/utils';

const WORK_SECONDS = 20 * 60;
const REST_SECONDS = 20;

export const EyeRest = () => {
    const [running, setRunning] = useState(false);
    const [resting, setResting] = useState(false);
    const [remaining, setRemaining] = useState(WORK_SECONDS);
    const endRef = useRef(0);
    const restingRef = useRef(false);

    useEffect(() => {
        if (!running) return;
        const timer = setInterval(() => {
            const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000));
            setRemaining(left);
            if (left <= 0) {
                const nextResting = !restingRef.current;
                restingRef.current = nextResting;
                setResting(nextResting);
                playBeep(nextResting ? 660 : 880, 300);
                endRef.current = Date.now() + (nextResting ? REST_SECONDS : WORK_SECONDS) * 1000;
            }
        }, 500);
        return () => clearInterval(timer);
    }, [running]);

    const start = () => {
        restingRef.current = false;
        setResting(false);
        setRemaining(WORK_SECONDS);
        endRef.current = Date.now() + WORK_SECONDS * 1000;
        setRunning(true);
    };

    const stop = () => {
        setRunning(false);
        setResting(false);
        setRemaining(WORK_SECONDS);
    };

    const format = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 opacity-80">
                <Eye size={16} />
                <span className="font-medium text-sm">护眼提醒</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
                {running ? (
                    <>
                        <div className={`text-[11px] ${resting ? 'text-green-400 animate-pulse' : 'opacity-50'}`}>
                            {resting ? '远眺 6 米外 20 秒' : '专注中'}
                        </div>
                        <div className="text-3xl font-mono font-light tabular-nums">{format(remaining)}</div>
                        <button onClick={stop} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs transition-colors">
                            <Square size={12} />
                            停止
                        </button>
                    </>
                ) : (
                    <>
                        <div className="text-[11px] opacity-50 text-center leading-relaxed">20-20-20 法则<br />每 20 分钟远眺 20 秒</div>
                        <button onClick={start} className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-xs transition-colors">
                            <Play size={12} />
                            开始
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};