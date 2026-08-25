import { useState } from 'react';
import { KeyRound, RefreshCw, Copy, Check } from 'lucide-react';

export const PasswordGenerator = () => {
    const [length, setLength] = useState(16);
    const [useUpper, setUseUpper] = useState(true);
    const [useDigits, setUseDigits] = useState(true);
    const [useSymbols, setUseSymbols] = useState(false);
    const [password, setPassword] = useState('');
    const [copied, setCopied] = useState(false);

    const generate = () => {
        let chars = 'abcdefghijklmnopqrstuvwxyz';
        if (useUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (useDigits) chars += '0123456789';
        if (useSymbols) chars += '!@#$%^&*()-_=+[]{}';
        const bytes = new Uint32Array(length);
        crypto.getRandomValues(bytes);
        setPassword(Array.from(bytes, b => chars[b % chars.length]).join(''));
        setCopied(false);
    };

    const copy = async () => {
        if (!password) return;
        await navigator.clipboard.writeText(password);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const toggles = [
        { label: 'A-Z', value: useUpper, set: setUseUpper },
        { label: '0-9', value: useDigits, set: setUseDigits },
        { label: '#$&', value: useSymbols, set: setUseSymbols }
    ];

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <KeyRound size={16} />
                <span className="font-medium text-sm">密码生成</span>
            </div>
            <div className="flex-1 flex flex-col justify-center gap-2.5">
                <div className="flex items-center gap-2 bg-white/10 border border-white/5 rounded-lg px-3 py-2">
                    <span className="flex-1 font-mono text-xs truncate min-h-[16px]">{password || '点击生成'}</span>
                    <button onClick={copy} className="opacity-60 hover:opacity-100 transition-opacity">
                        {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                    </button>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                    <span className="opacity-60 w-10">长度 {length}</span>
                    <input
                        type="range"
                        min={8}
                        max={32}
                        value={length}
                        onChange={e => setLength(Number(e.target.value))}
                        className="flex-1 accent-blue-500"
                    />
                </div>
                <div className="flex gap-1.5">
                    {toggles.map(t => (
                        <button
                            key={t.label}
                            onClick={() => t.set(!t.value)}
                            className={`flex-1 py-1 rounded-lg text-[11px] font-mono transition-colors ${t.value ? 'bg-blue-600' : 'bg-white/10 hover:bg-white/20 opacity-60'}`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <button onClick={generate} className="flex items-center justify-center gap-1.5 w-full bg-white/10 hover:bg-white/20 rounded-lg py-1.5 text-xs transition-colors">
                    <RefreshCw size={12} />
                    生成
                </button>
            </div>
        </div>
    );
};