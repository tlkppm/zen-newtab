import { useState, useEffect } from 'react';
import { ScrollText } from 'lucide-react';
import { Solar } from 'lunar-javascript';

interface AlmanacData {
    lunarDate: string;
    ganZhi: string;
    zodiac: string;
    term: string;
    yi: string[];
    ji: string[];
}

const readAlmanac = (): AlmanacData => {
    const solar = Solar.fromDate(new Date());
    const lunar = solar.getLunar();
    return {
        lunarDate: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
        ganZhi: `${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日`,
        zodiac: lunar.getYearShengXiao(),
        term: lunar.getJieQi() || '',
        yi: (lunar.getDayYi() || []).slice(0, 4),
        ji: (lunar.getDayJi() || []).slice(0, 4)
    };
};

export const LunarAlmanac = () => {
    const [data, setData] = useState<AlmanacData>(readAlmanac);

    useEffect(() => {
        const timer = setInterval(() => setData(readAlmanac()), 3600000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="w-full h-full flex flex-col p-4 text-white select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30">
            <div className="flex items-center gap-2 mb-2 opacity-80">
                <ScrollText size={16} />
                <span className="font-medium text-sm">今日黄历</span>
                {data.term && <span className="ml-auto text-[10px] text-blue-400">{data.term}</span>}
            </div>
            <div className="text-center mb-2">
                <div className="text-xl font-light">{data.lunarDate}</div>
                <div className="text-[10px] opacity-40 mt-0.5">{data.ganZhi} · 属{data.zodiac}</div>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-2 min-h-0">
                <div className="bg-white/5 rounded-lg p-2 overflow-hidden">
                    <div className="text-[11px] text-green-400 mb-1">宜</div>
                    <div className="flex flex-wrap gap-1">
                        {data.yi.map(item => (
                            <span key={item} className="text-[10px] opacity-70 bg-white/10 rounded px-1.5 py-0.5">{item}</span>
                        ))}
                    </div>
                </div>
                <div className="bg-white/5 rounded-lg p-2 overflow-hidden">
                    <div className="text-[11px] text-red-400 mb-1">忌</div>
                    <div className="flex flex-wrap gap-1">
                        {data.ji.map(item => (
                            <span key={item} className="text-[10px] opacity-70 bg-white/10 rounded px-1.5 py-0.5">{item}</span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};