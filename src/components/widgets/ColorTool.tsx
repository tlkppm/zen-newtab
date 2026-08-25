import { useState } from 'react';
import { Palette, Copy, Check } from 'lucide-react';

const hexToRgb = (hex: string) => {
    const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!match) return null;
    return { r: parseInt(match[1], 16), g: parseInt(match[2], 16), b: parseInt(match[3], 16) };
};

const rgbToHsl = (r: number, g: number, b: number) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = 0;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
};

export const ColorTool = () => {
    const [color, setColor] = useState('#3b82f6');
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const rgb = hexToRgb(color);
    const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;

    const formats = [
        { key: 'hex', text: color.toUpperCase() },
        { key: 'rgb', text: rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : '--' },
        { key: 'hsl', text: hsl ? `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` : '--' }
    ];

    const copy = async (key: string, text: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 1500);
    };

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <Palette size={16} />
                <span className="font-medium text-sm">颜色工具</span>
            </div>
            <div className="flex-1 flex flex-col justify-center gap-2">
                <div className="flex items-center gap-2">
                    <input
                        type="color"
                        value={color}
                        onChange={e => setColor(e.target.value)}
                        className="w-9 h-9 rounded-lg cursor-pointer bg-transparent border border-white/10"
                    />
                    <div className="flex-1 h-9 rounded-lg border border-white/10" style={{ background: color }} />
                </div>
                {formats.map(fmt => (
                    <button
                        key={fmt.key}
                        onClick={() => copy(fmt.key, fmt.text)}
                        className="flex items-center justify-between bg-white/5 hover:bg-white/15 rounded-lg px-3 py-1.5 text-xs font-mono transition-colors group"
                    >
                        <span className="truncate">{fmt.text}</span>
                        {copiedKey === fmt.key
                            ? <Check size={12} className="text-green-400 shrink-0" />
                            : <Copy size={12} className="opacity-0 group-hover:opacity-60 shrink-0" />}
                    </button>
                ))}
            </div>
        </div>
    );
};