import { useState, useEffect } from 'react';
import { CalendarCheck2, Plus, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';

interface Habit {
    id: string;
    name: string;
    checks: Record<string, boolean>;
}

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

export const HabitTracker = () => {
    const [habits, setHabits] = useState<Habit[]>(() => {
        const saved = localStorage.getItem('zen-habits');
        return saved ? JSON.parse(saved) : [{ id: '1', name: '早睡', checks: {} }];
    });
    const [input, setInput] = useState('');

    useEffect(() => {
        localStorage.setItem('zen-habits', JSON.stringify(habits));
    }, [habits]);

    const weekStart = dayjs().day() === 0 ? dayjs().subtract(6, 'day') : dayjs().startOf('week').add(1, 'day');
    const weekDates = Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day').format('YYYY-MM-DD'));
    const today = dayjs().format('YYYY-MM-DD');

    const add = (e: React.FormEvent) => {
        e.preventDefault();
        const name = input.trim();
        if (!name) return;
        setHabits([...habits, { id: Date.now().toString(), name, checks: {} }]);
        setInput('');
    };

    const remove = (id: string) => setHabits(habits.filter(h => h.id !== id));

    const toggle = (id: string, date: string) => {
        if (dayjs(date).isAfter(dayjs(), 'day')) return;
        setHabits(habits.map(h => h.id === id ? { ...h, checks: { ...h.checks, [date]: !h.checks[date] } } : h));
    };

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <CalendarCheck2 size={16} />
                <span className="font-medium text-sm">习惯打卡</span>
            </div>
            <div className="grid grid-cols-[1fr_repeat(7,18px)] gap-x-1 gap-y-1.5 items-center text-[10px]">
                <span />
                {WEEK_LABELS.map((label, i) => (
                    <span key={label} className={`text-center ${weekDates[i] === today ? 'text-blue-400' : 'opacity-40'}`}>{label}</span>
                ))}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar mt-1">
                {habits.map(habit => (
                    <div key={habit.id} className="group grid grid-cols-[1fr_repeat(7,18px)] gap-x-1 gap-y-1 items-center py-1">
                        <span className="flex items-center gap-1 text-xs truncate pr-1">
                            <button onClick={() => remove(habit.id)} className="opacity-0 group-hover:opacity-50 hover:!opacity-100 transition-opacity shrink-0">
                                <Trash2 size={10} />
                            </button>
                            <span className="truncate">{habit.name}</span>
                        </span>
                        {weekDates.map(date => {
                            const future = dayjs(date).isAfter(dayjs(), 'day');
                            return (
                                <button
                                    key={date}
                                    onClick={() => toggle(habit.id, date)}
                                    disabled={future}
                                    className={`w-[14px] h-[14px] mx-auto rounded transition-colors ${
                                        habit.checks[date]
                                            ? 'bg-blue-500'
                                            : future
                                                ? 'bg-white/5'
                                                : 'bg-white/10 hover:bg-white/25'
                                    }`}
                                />
                            );
                        })}
                    </div>
                ))}
            </div>
            <form onSubmit={add} className="flex gap-1.5 mt-1">
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="添加习惯..."
                    className="flex-1 min-w-0 bg-white/10 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs placeholder-white/30 focus:outline-none focus:bg-white/20 transition-all"
                />
                <button type="submit" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                    <Plus size={13} />
                </button>
            </form>
        </div>
    );
};