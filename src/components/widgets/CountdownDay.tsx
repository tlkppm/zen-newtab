import { useState, useEffect } from 'react';
import { CalendarClock, Pencil } from 'lucide-react';
import dayjs from 'dayjs';

interface CountdownConfig {
    title: string;
    date: string;
}

export const CountdownDay = () => {
    const [config, setConfig] = useState<CountdownConfig | null>(() => {
        const saved = localStorage.getItem('zen-countdown-day');
        return saved ? JSON.parse(saved) : null;
    });
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState('');
    const [date, setDate] = useState('');

    useEffect(() => {
        if (config) localStorage.setItem('zen-countdown-day', JSON.stringify(config));
    }, [config]);

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !date) return;
        setConfig({ title: title.trim(), date });
        setEditing(false);
    };

    if (!config || editing) {
        return (
            <div className="w-full h-full flex flex-col justify-center p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10">
                <div className="flex items-center gap-1.5 text-xs opacity-60 mb-2">
                    <CalendarClock size={14} />
                    <span>设置倒数日</span>
                </div>
                <form onSubmit={save} className="space-y-2">
                    <input
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        placeholder="事件名称"
                        className="w-full bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 text-xs placeholder-white/30 focus:outline-none focus:bg-white/20 transition-all"
                    />
                    <input
                        type="date"
                        value={date}
                        onChange={e => setDate(e.target.value)}
                        className="w-full bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:bg-white/20 transition-all"
                    />
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 rounded-lg py-1.5 text-xs transition-colors">保存</button>
                </form>
            </div>
        );
    }

    const days = dayjs(config.date).startOf('day').diff(dayjs().startOf('day'), 'day');

    return (
        <div className="group w-full h-full flex flex-col items-center justify-center p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30 relative">
            <button
                onClick={() => { setTitle(config.title); setDate(config.date); setEditing(true); }}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity"
            >
                <Pencil size={12} />
            </button>
            <div className="flex items-center gap-1.5 text-xs opacity-60 mb-1">
                <CalendarClock size={14} />
                <span className="truncate max-w-[140px]">{config.title}</span>
            </div>
            <div className="text-4xl font-light">{Math.abs(days)}</div>
            <div className="text-[10px] opacity-40 mt-1">{days >= 0 ? `天后 · ${config.date}` : `天前已过 · ${config.date}`}</div>
        </div>
    );
};