import { useState, useEffect } from 'react';
import { Globe } from 'lucide-react';

const ZONES = [
    { label: '北京', tz: 'Asia/Shanghai' },
    { label: '东京', tz: 'Asia/Tokyo' },
    { label: '伦敦', tz: 'Europe/London' },
    { label: '纽约', tz: 'America/New_York' },
    { label: '悉尼', tz: 'Australia/Sydney' }
];

export const WorldClock = () => {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <Globe size={16} />
                <span className="font-medium text-sm">世界时钟</span>
            </div>
            <div className="flex-1 flex flex-col justify-center gap-1.5 overflow-y-auto custom-scrollbar">
                {ZONES.map(zone => {
                    const time = new Intl.DateTimeFormat('zh-CN', { timeZone: zone.tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
                    const day = new Intl.DateTimeFormat('zh-CN', { timeZone: zone.tz, weekday: 'short' }).format(now);
                    return (
                        <div key={zone.tz} className="flex items-center justify-between text-sm">
                            <span className="opacity-70">{zone.label}</span>
                            <span className="flex items-center gap-2">
                                <span className="text-[10px] opacity-40">{day}</span>
                                <span className="font-mono">{time}</span>
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};