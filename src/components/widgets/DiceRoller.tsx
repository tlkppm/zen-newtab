import { useState, useRef, useEffect } from 'react';
import { Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from 'lucide-react';

const DICE_ICONS = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];

export const DiceRoller = () => {
    const [count, setCount] = useState(2);
    const [values, setValues] = useState<number[]>([3, 5]);
    const [rolling, setRolling] = useState(false);
    const rollRef = useRef(0);

    useEffect(() => () => clearInterval(rollRef.current), []);

    const roll = () => {
        if (rolling) return;
        setRolling(true);
        let ticks = 0;
        rollRef.current = window.setInterval(() => {
            setValues(Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1));
            ticks += 1;
            if (ticks >= 10) {
                clearInterval(rollRef.current);
                setRolling(false);
            }
        }, 70);
    };

    const total = values.reduce((sum, v) => sum + v, 0);

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 opacity-80">
                    <Dice5 size={16} />
                    <span className="font-medium text-sm">骰子</span>
                </div>
                <div className="flex gap-1">
                    {[1, 2, 3, 4].map(n => (
                        <button
                            key={n}
                            onClick={() => { setCount(n); setValues(v => v.slice(0, n).concat(Array.from({ length: Math.max(0, n - v.length) }, () => 1))); }}
                            className={`w-5 h-5 rounded text-[10px] transition-colors ${count === n ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20 opacity-60'}`}
                        >
                            {n}
                        </button>
                    ))}
                </div>
            </div>
            <button onClick={roll} className="flex-1 flex flex-col items-center justify-center gap-2 rounded-xl hover:bg-white/5 transition-colors">
                <div className={`flex gap-2 ${rolling ? 'animate-pulse' : ''}`}>
                    {values.map((value, i) => {
                        const Icon = DICE_ICONS[value - 1];
                        return <Icon key={i} size={34} strokeWidth={1.5} />;
                    })}
                </div>
                <div className="text-[11px] opacity-50">合计 {total} · 点击投掷</div>
            </button>
        </div>
    );
};