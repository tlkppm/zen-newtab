import { useState, useEffect, useRef } from 'react';
import { Shuffle, Plus, X } from 'lucide-react';

export const RandomPicker = () => {
    const [options, setOptions] = useState<string[]>(() => {
        const saved = localStorage.getItem('zen-random-options');
        return saved ? JSON.parse(saved) : ['吃面', '吃饭', '吃饺子'];
    });
    const [input, setInput] = useState('');
    const [result, setResult] = useState<string | null>(null);
    const [rolling, setRolling] = useState(false);
    const rollRef = useRef(0);

    useEffect(() => {
        localStorage.setItem('zen-random-options', JSON.stringify(options));
    }, [options]);

    useEffect(() => () => clearInterval(rollRef.current), []);

    const add = (e: React.FormEvent) => {
        e.preventDefault();
        const value = input.trim();
        if (!value || options.includes(value)) return;
        setOptions([...options, value]);
        setInput('');
    };

    const remove = (option: string) => {
        setOptions(options.filter(o => o !== option));
        if (result === option) setResult(null);
    };

    const pick = () => {
        if (options.length === 0 || rolling) return;
        setRolling(true);
        let ticks = 0;
        rollRef.current = window.setInterval(() => {
            setResult(options[Math.floor(Math.random() * options.length)]);
            ticks += 1;
            if (ticks >= 12) {
                clearInterval(rollRef.current);
                setRolling(false);
            }
        }, 80);
    };

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <Shuffle size={16} />
                <span className="font-medium text-sm">随机决定</span>
            </div>
            <div className={`text-center text-xl font-medium py-2 min-h-[40px] transition-colors ${rolling ? 'text-blue-300' : 'text-blue-400'}`}>
                {result ?? '?'}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 mb-2">
                {options.map(option => (
                    <div key={option} className="group flex items-center justify-between bg-white/5 rounded-lg px-2.5 py-1 text-xs">
                        <span className="truncate">{option}</span>
                        <button onClick={() => remove(option)} className="opacity-0 group-hover:opacity-60 hover:!opacity-100 transition-opacity">
                            <X size={11} />
                        </button>
                    </div>
                ))}
            </div>
            <form onSubmit={add} className="flex gap-1.5">
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="添加选项"
                    className="flex-1 min-w-0 bg-white/10 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs placeholder-white/30 focus:outline-none focus:bg-white/20 transition-all"
                />
                <button type="submit" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
                    <Plus size={13} />
                </button>
                <button type="button" onClick={pick} className="px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs transition-colors">
                    抽
                </button>
            </form>
        </div>
    );
};