import { useState, useEffect } from 'react';

const SYNODIC = 29.53058867;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

const PHASES = [
    { name: '新月', limit: 1.0 },
    { name: '娥眉月', limit: 6.38 },
    { name: '上弦月', limit: 8.38 },
    { name: '盈凸月', limit: 13.77 },
    { name: '满月', limit: 15.77 },
    { name: '亏凸月', limit: 21.15 },
    { name: '下弦月', limit: 23.15 },
    { name: '残月', limit: 28.53 },
    { name: '新月', limit: SYNODIC }
];

export const MoonPhase = () => {
    const [age, setAge] = useState(0);

    useEffect(() => {
        const update = () => {
            const days = (Date.now() - REF_NEW_MOON) / 86400000;
            setAge(((days % SYNODIC) + SYNODIC) % SYNODIC);
        };
        update();
        const timer = setInterval(update, 3600000);
        return () => clearInterval(timer);
    }, []);

    const phase = PHASES.find(p => age <= p.limit) ?? PHASES[0];
    const illumination = (1 - Math.cos((age / SYNODIC) * 2 * Math.PI)) / 2;
    const waxing = age < SYNODIC / 2;
    const halfBright = illumination >= 0.5;
    const rx = Math.abs(Math.cos((age / SYNODIC) * 2 * Math.PI)) * 38;
    const outerSweep = waxing ? 1 : 0;
    const innerSweep = halfBright ? (waxing ? 1 : 0) : (waxing ? 0 : 1);

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <svg viewBox="0 0 100 100" className="w-2/3 max-w-[110px] aspect-square">
                <circle cx="50" cy="50" r="38" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
                <path
                    d={`M 50 12 A 38 38 0 0 ${outerSweep} 50 88 A ${rx.toFixed(2)} 38 0 0 ${innerSweep} 50 12 Z`}
                    fill="rgba(250,245,220,0.85)"
                />
            </svg>
            <div className="text-sm font-medium mt-2">{phase.name}</div>
            <div className="text-[10px] opacity-40 mt-0.5">月龄 {age.toFixed(1)} 天 · 亮度 {(illumination * 100).toFixed(0)}%</div>
        </div>
    );
};