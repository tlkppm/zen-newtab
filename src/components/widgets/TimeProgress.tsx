import { useState, useEffect } from 'react';
import { Activity } from 'lucide-react';
import dayjs from 'dayjs';

export const TimeProgress = () => {
    const [now, setNow] = useState(dayjs());

    useEffect(() => {
        const timer = setInterval(() => setNow(dayjs()), 60000);
        return () => clearInterval(timer);
    }, []);

    const dayPct = ((now.hour() * 60 + now.minute()) / 1440) * 100;
    const weekDay = now.day() === 0 ? 7 : now.day();
    const weekPct = (((weekDay - 1) * 1440 + now.hour() * 60 + now.minute()) / (7 * 1440)) * 100;
    const monthPct = ((now.date() - 1 + dayPct / 100) / now.daysInMonth()) * 100;
    const yearPct = (now.diff(now.startOf('year'), 'minute') / now.endOf('year').diff(now.startOf('year'), 'minute')) * 100;

    const rows = [
        { label: '今日', pct: dayPct },
        { label: '本周', pct: weekPct },
        { label: '本月', pct: monthPct },
        { label: '今年', pct: yearPct }
    ];

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <Activity size={16} />
                <span className="font-medium text-sm">时间进度</span>
            </div>
            <div className="flex-1 flex flex-col justify-center gap-2.5">
                {rows.map(row => (
                    <div key={row.label}>
                        <div className="flex justify-between text-[11px] mb-1">
                            <span className="opacity-60">{row.label}</span>
                            <span className="font-mono opacity-80">{row.pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full rounded-full bg-blue-500/70 transition-all duration-1000" style={{ width: `${row.pct}%` }} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};