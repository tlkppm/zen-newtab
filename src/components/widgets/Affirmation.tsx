import { useState, useEffect } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import dayjs from 'dayjs';

const LINES = [
    '慢慢来，比较快。',
    '今天的努力，是明天的底气。',
    '把注意力放在你能控制的事情上。',
    '完成比完美更重要。',
    '深呼吸，一次只做一件事。',
    '你不必发光，只需要持续。',
    '休息也是前进的一部分。',
    '小步前进，也是前进。',
    '别和昨天的自己过不去。',
    '专注当下，答案会自己出现。',
    '简单的事情重复做，重复的事情用心做。',
    '接受不确定，才有新的可能。',
    '你已经比想象中走得更远了。',
    '少即是多，慢即是快。',
    '与其焦虑，不如开始。',
    '今天也要好好吃饭，好好睡觉。',
    '不必事事满分，及格也很好。',
    '留一点空白，给灵感生长。',
    '善待自己，是效率的前提。',
    '风会记得每一朵花的香。',
    '当下即是最好的时机。',
    '整理桌面，也是整理心情。',
    '所有的坚持，终将美好。',
    '安静下来，世界会更清晰。'
];

const dailyIndex = () => (dayjs().year() * 366 + dayjs().month() * 31 + dayjs().date()) % LINES.length;

export const Affirmation = () => {
    const [index, setIndex] = useState(dailyIndex);

    useEffect(() => {
        const timer = setInterval(() => setIndex(dailyIndex()), 3600000);
        return () => clearInterval(timer);
    }, []);

    const shuffle = () => {
        setIndex(prev => {
            let next = Math.floor(Math.random() * LINES.length);
            if (next === prev) next = (next + 1) % LINES.length;
            return next;
        });
    };

    return (
        <div className="group w-full h-full flex flex-col items-center justify-center p-5 text-white text-center select-none bg-black/20 backdrop-blur-md rounded-2xl border border-white/10 transition-all duration-300 hover:bg-black/30 relative">
            <Sparkles size={18} className="mb-2 opacity-40" />
            <p className="text-base font-light leading-relaxed opacity-90">{LINES[index]}</p>
            <button
                onClick={shuffle}
                className="absolute bottom-2 right-2 p-1.5 rounded-full opacity-0 group-hover:opacity-50 hover:!opacity-100 hover:bg-white/10 transition-all"
            >
                <RefreshCw size={12} />
            </button>
        </div>
    );
};