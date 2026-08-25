import { useState } from 'react';

const KEYS = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '='];

export const Calculator = () => {
    const [display, setDisplay] = useState('0');
    const [prev, setPrev] = useState<number | null>(null);
    const [op, setOp] = useState<string | null>(null);
    const [waiting, setWaiting] = useState(false);

    const compute = (a: number, b: number, operator: string) => {
        switch (operator) {
            case '+': return a + b;
            case '−': return a - b;
            case '×': return a * b;
            case '÷': return b === 0 ? NaN : a / b;
            default: return b;
        }
    };

    const press = (key: string) => {
        if (key === 'C') {
            setDisplay('0');
            setPrev(null);
            setOp(null);
            setWaiting(false);
            return;
        }
        if (key === '⌫') {
            setDisplay(d => (d.length > 1 ? d.slice(0, -1) : '0'));
            return;
        }
        if (key === '%') {
            setDisplay(d => String(parseFloat(d) / 100));
            return;
        }
        if (key === '.') {
            if (waiting) {
                setDisplay('0.');
                setWaiting(false);
            } else if (!display.includes('.')) {
                setDisplay(d => d + '.');
            }
            return;
        }
        if (/^\d$/.test(key)) {
            if (waiting) {
                setDisplay(key);
                setWaiting(false);
            } else {
                setDisplay(d => (d === '0' ? key : d.length < 12 ? d + key : d));
            }
            return;
        }
        const current = parseFloat(display);
        if (key === '=') {
            if (op !== null && prev !== null) {
                const result = compute(prev, current, op);
                setDisplay(Number.isFinite(result) ? String(parseFloat(result.toPrecision(12))) : '错误');
                setPrev(null);
                setOp(null);
                setWaiting(true);
            }
            return;
        }
        if (op !== null && prev !== null && !waiting) {
            const result = compute(prev, current, op);
            setPrev(result);
            setDisplay(Number.isFinite(result) ? String(parseFloat(result.toPrecision(12))) : '错误');
        } else {
            setPrev(current);
        }
        setOp(key);
        setWaiting(true);
    };

    return (
        <div className="w-full h-full flex flex-col p-3 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="text-right text-2xl font-mono font-light px-2 py-2 truncate">{display}</div>
            <div className="flex-1 grid grid-cols-4 gap-1.5">
                {KEYS.map(key => (
                    <button
                        key={key}
                        onClick={() => press(key)}
                        className={`rounded-lg text-sm transition-colors ${
                            key === '='
                                ? 'col-span-2 bg-blue-600 hover:bg-blue-500'
                                : /[÷×−+]/.test(key)
                                    ? 'bg-white/15 hover:bg-white/25'
                                    : 'bg-white/5 hover:bg-white/15'
                        }`}
                    >
                        {key}
                    </button>
                ))}
            </div>
        </div>
    );
};