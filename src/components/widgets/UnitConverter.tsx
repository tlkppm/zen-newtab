import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';

type Category = 'length' | 'weight' | 'temp';

const UNITS: Record<Category, { label: string; units: Record<string, string> }> = {
    length: { label: '长度', units: { m: '米', km: '千米', cm: '厘米', mi: '英里', ft: '英尺' } },
    weight: { label: '重量', units: { kg: '千克', g: '克', lb: '磅', oz: '盎司' } },
    temp: { label: '温度', units: { c: '摄氏度', f: '华氏度', k: '开尔文' } }
};

const TO_BASE: Record<string, number> = { m: 1, km: 1000, cm: 0.01, mi: 1609.344, ft: 0.3048, kg: 1, g: 0.001, lb: 0.45359237, oz: 0.028349523 };

const convert = (value: number, from: string, to: string, category: Category): number => {
    if (category === 'temp') {
        let celsius = value;
        if (from === 'f') celsius = (value - 32) * 5 / 9;
        if (from === 'k') celsius = value - 273.15;
        if (to === 'c') return celsius;
        if (to === 'f') return celsius * 9 / 5 + 32;
        return celsius + 273.15;
    }
    return (value * TO_BASE[from]) / TO_BASE[to];
};

export const UnitConverter = () => {
    const [category, setCategory] = useState<Category>('length');
    const [input, setInput] = useState('1');
    const [from, setFrom] = useState('m');
    const [to, setTo] = useState('km');

    const switchCategory = (next: Category) => {
        setCategory(next);
        const keys = Object.keys(UNITS[next].units);
        setFrom(keys[0]);
        setTo(keys[1]);
    };

    const value = parseFloat(input);
    const result = Number.isFinite(value) ? convert(value, from, to, category) : NaN;

    const selectClass = 'flex-1 bg-white/10 border border-white/5 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:bg-white/20 transition-all [&>option]:bg-zinc-900';

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <ArrowLeftRight size={16} />
                <span className="font-medium text-sm">单位换算</span>
            </div>
            <div className="flex gap-1 mb-3">
                {(Object.keys(UNITS) as Category[]).map(key => (
                    <button
                        key={key}
                        onClick={() => switchCategory(key)}
                        className={`px-2.5 py-1 rounded-full text-[11px] transition-colors ${category === key ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20'}`}
                    >
                        {UNITS[key].label}
                    </button>
                ))}
            </div>
            <div className="flex-1 flex flex-col justify-center gap-2">
                <input
                    type="number"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    className="w-full bg-white/10 border border-white/5 rounded-lg px-3 py-1.5 text-sm font-mono focus:outline-none focus:bg-white/20 transition-all"
                />
                <div className="flex gap-2">
                    <select value={from} onChange={e => setFrom(e.target.value)} className={selectClass}>
                        {Object.entries(UNITS[category].units).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                        ))}
                    </select>
                    <select value={to} onChange={e => setTo(e.target.value)} className={selectClass}>
                        {Object.entries(UNITS[category].units).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                        ))}
                    </select>
                </div>
                <div className="text-center text-lg font-mono mt-1 truncate">
                    {Number.isFinite(result) ? parseFloat(result.toPrecision(8)) : '--'}
                    <span className="text-xs opacity-50 ml-1">{UNITS[category].units[to]}</span>
                </div>
            </div>
        </div>
    );
};