import { useState, useEffect } from 'react';

export const AnalogClock = () => {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const h = now.getHours() % 12;
    const m = now.getMinutes();
    const s = now.getSeconds();
    const hourAngle = h * 30 + m * 0.5;
    const minuteAngle = m * 6 + s * 0.1;
    const secondAngle = s * 6;

    const hand = (angle: number, length: number) => ({
        x2: 50 + Math.sin((angle * Math.PI) / 180) * length,
        y2: 50 - Math.cos((angle * Math.PI) / 180) * length
    });

    return (
        <div className="w-full h-full flex items-center justify-center p-3 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <svg viewBox="0 0 100 100" className="h-full aspect-square">
                <circle cx="50" cy="50" r="47" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
                {Array.from({ length: 12 }).map((_, i) => {
                    const angle = (i * 30 * Math.PI) / 180;
                    return (
                        <line
                            key={i}
                            x1={50 + Math.sin(angle) * 41}
                            y1={50 - Math.cos(angle) * 41}
                            x2={50 + Math.sin(angle) * 45}
                            y2={50 - Math.cos(angle) * 45}
                            stroke="rgba(255,255,255,0.5)"
                            strokeWidth={i % 3 === 0 ? 2 : 1}
                        />
                    );
                })}
                <line x1="50" y1="50" {...hand(hourAngle, 22)} stroke="white" strokeWidth="3" strokeLinecap="round" />
                <line x1="50" y1="50" {...hand(minuteAngle, 32)} stroke="rgba(255,255,255,0.8)" strokeWidth="2" strokeLinecap="round" />
                <line x1="50" y1="50" {...hand(secondAngle, 38)} stroke="#3B82F6" strokeWidth="1" strokeLinecap="round" />
                <circle cx="50" cy="50" r="2.5" fill="#3B82F6" />
            </svg>
        </div>
    );
};