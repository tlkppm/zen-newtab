import { useState } from 'react';
import { Type } from 'lucide-react';

export const TextCounter = () => {
    const [text, setText] = useState('');

    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, '').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const lines = text ? text.split('\n').length : 0;

    const stats = [
        { label: '字符', value: chars },
        { label: '去空格', value: charsNoSpace },
        { label: '中文', value: cjk },
        { label: '单词', value: words },
        { label: '行数', value: lines }
    ];

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <Type size={16} />
                <span className="font-medium text-sm">字数统计</span>
            </div>
            <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="输入或粘贴文本..."
                className="flex-1 w-full bg-white/10 border border-white/5 rounded-lg px-3 py-2 text-xs placeholder-white/30 focus:outline-none focus:bg-white/15 transition-all resize-none custom-scrollbar"
            />
            <div className="grid grid-cols-5 gap-1 mt-2 text-center">
                {stats.map(stat => (
                    <div key={stat.label} className="bg-white/5 rounded-lg py-1.5">
                        <div className="text-sm font-mono">{stat.value}</div>
                        <div className="text-[9px] opacity-50">{stat.label}</div>
                    </div>
                ))}
            </div>
        </div>
    );
};