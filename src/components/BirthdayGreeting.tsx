import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { X, Volume2, VolumeX, Sparkles, RefreshCw, Flame } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import dayjs from 'dayjs';
import { Solar } from 'lunar-javascript';
import { DynamicBackground } from './DynamicBackground';

interface BirthdayGreetingProps {
  onDismiss: () => void;
}

interface WishCollection {
  title: string;
  lines: string[];
  closing: string;
}

const WISH_COLLECTIONS: WishCollection[] = [
  {
    title: '星夜寄语',
    lines: [
      '愿你在喧嚣的世界里，始终保有一方静谧天地。',
      '所有认真走过的路，终会在新的一岁化作微光。',
      '愿风有约，花不误，岁岁年年皆自在从容。',
    ],
    closing: '新岁启封，万事顺遂',
  },
  {
    title: '烛光与热爱',
    lines: [
      '把过往的疲惫轻轻放下，今夜只留给温暖与星光。',
      '新的一岁，不必急于赶路，去感受每一次心动与热爱。',
      '愿你所念皆如愿，所行皆坦途。',
    ],
    closing: '心有所栖，奔赴山海',
  },
  {
    title: '四季与晨昏',
    lines: [
      '愿春有清风拂面，夏有林荫可栖，秋有明月相照，冬有暖灯可依。',
      '在往后的每个平凡清晨，都能与更好的自己不期而遇。',
      '不慌不忙，自有锋芒，亦自有归处。',
    ],
    closing: '四时皆安，欢喜常伴',
  },
  {
    title: '岁月与初心',
    lines: [
      '又长一岁，不是时间的流逝，而是生命愈发丰盈的开始。',
      '愿你永远保有一点清澈、一点勇气，与随时重新出发的底气。',
      '愿往后的日子，温柔且闪耀。',
    ],
    closing: '生辰喜乐，长乐未央',
  },
];

const resolveAssetUrl = (filename: string): string => {
  const runtime = typeof chrome !== 'undefined' ? chrome.runtime : undefined;
  return runtime?.getURL ? runtime.getURL(filename) : `/${filename}`;
};

export const BirthdayGreeting = ({ onDismiss }: BirthdayGreetingProps) => {
  const [stage, setStage] = useState<'envelope' | 'celebration'>('envelope');
  const [isVisible, setIsVisible] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [wished, setWished] = useState(false);
  const [wishIndex, setWishIndex] = useState(0);
  const [burstTrigger, setBurstTrigger] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const dismissedRef = useRef(false);

  const sceneUrl = useMemo(() => resolveAssetUrl('birthday-scene.jpg'), []);
  const cardArtUrl = useMemo(() => resolveAssetUrl('birthday-card-art.jpg'), []);

  const dateInfo = useMemo(() => {
    const now = new Date();
    const solar = Solar.fromDate(now);
    const lunar = solar.getLunar();
    return {
      solarText: dayjs(now).format('YYYY.MM.DD'),
      lunarText: `${lunar.getYearInGanZhi()}年 ${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    };
  }, []);

  const clearFadeTimer = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const audio = new Audio(resolveAssetUrl('birthday-song.mp3'));
    audio.loop = true;
    audio.volume = 0;
    audioRef.current = audio;

    return () => {
      clearFadeTimer();
      audio.pause();
      audioRef.current = null;
    };
  }, [clearFadeTimer]);

  const fadeInAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    clearFadeTimer();
    audio.volume = 0;
    audio
      .play()
      .then(() => {
        setIsPlaying(true);
        fadeTimerRef.current = window.setInterval(() => {
          if (!audioRef.current) {
            clearFadeTimer();
            return;
          }
          if (audioRef.current.volume < 0.42) {
            audioRef.current.volume = Math.min(0.45, audioRef.current.volume + 0.04);
          } else {
            clearFadeTimer();
          }
        }, 60);
      })
      .catch(() => {
        setIsPlaying(false);
      });
  }, [clearFadeTimer]);

  const fadeOutAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    clearFadeTimer();
    fadeTimerRef.current = window.setInterval(() => {
      if (!audioRef.current) {
        clearFadeTimer();
        return;
      }
      if (audioRef.current.volume > 0.05) {
        audioRef.current.volume = Math.max(0, audioRef.current.volume - 0.06);
      } else {
        clearFadeTimer();
        audioRef.current.pause();
        audioRef.current.volume = 0;
        setIsPlaying(false);
      }
    }, 50);
  }, [clearFadeTimer]);

  const toggleMusic = useCallback(() => {
    if (isPlaying) {
      fadeOutAudio();
    } else {
      fadeInAudio();
    }
  }, [isPlaying, fadeInAudio, fadeOutAudio]);

  const handleOpen = useCallback(() => {
    setStage('celebration');
    setBurstTrigger((n) => n + 1);
    fadeInAudio();
  }, [fadeInAudio]);

  const handleWish = useCallback(() => {
    setWished((prev) => !prev);
    setBurstTrigger((n) => n + 1);
  }, []);

  const handleCycleWish = useCallback(() => {
    setWishIndex((prev) => (prev + 1) % WISH_COLLECTIONS.length);
  }, []);

  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setIsVisible(false);
    fadeOutAudio();
  }, [fadeOutAudio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDismiss]);

  const activeWish = WISH_COLLECTIONS[wishIndex];

  return (
    <motion.div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-zinc-950 select-none pt-20 pb-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: isVisible ? 1 : 0 }}
      transition={{ duration: isVisible ? 0.65 : 0.4, ease: 'easeOut' }}
      onAnimationComplete={() => {
        if (!isVisible) onDismiss();
      }}
    >
      <motion.img
        src={sceneUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        initial={{ scale: 1.08, opacity: 0.75 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
      />

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(10, 12, 22, 0.25) 0%, rgba(7, 9, 16, 0.72) 100%)',
        }}
      />

      <DynamicBackground burstTrigger={burstTrigger} />

      <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between">
        <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-zinc-950/55 backdrop-blur-xl border border-amber-200/15 text-amber-100/80 text-xs tracking-widest">
          <span className="font-mono">{dateInfo.solarText}</span>
          <span className="w-px h-3 bg-amber-200/20" />
          <span>{dateInfo.lunarText}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMusic}
            className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-zinc-950/55 hover:bg-zinc-900/75 backdrop-blur-xl border border-amber-200/15 text-amber-100/80 hover:text-amber-100 text-xs transition-colors"
            title={isPlaying ? '静音背景音乐' : '播放生日音乐'}
          >
            {isPlaying ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span className="hidden sm:inline">{isPlaying ? '旋律播放中' : '开启旋律'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-2 rounded-full bg-zinc-950/55 hover:bg-zinc-900/75 backdrop-blur-xl border border-amber-200/15 text-amber-100/70 hover:text-white transition-colors"
            title="关闭 (Esc)"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-4xl px-5">
        <AnimatePresence mode="wait">
          {stage === 'envelope' && (
            <motion.div
              key="envelope"
              className="flex flex-col items-center justify-center"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 1.05 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.button
                type="button"
                onClick={handleOpen}
                whileHover={{ y: -6, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="group relative w-[330px] sm:w-[410px] h-[230px] sm:h-[260px] rounded-2xl text-left focus:outline-none cursor-pointer"
              >
                <div className="absolute -inset-6 rounded-3xl bg-amber-300/10 blur-3xl opacity-60 group-hover:opacity-95 transition-opacity duration-500 pointer-events-none" />

                <div className="relative w-full h-full rounded-2xl overflow-hidden bg-gradient-to-br from-zinc-900/95 via-slate-950/95 to-zinc-950/98 border border-amber-200/25 shadow-[0_28px_70px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
                  <div className="absolute inset-2.5 rounded-xl border border-amber-200/12 pointer-events-none" />

                  <svg
                    viewBox="0 0 410 260"
                    fill="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M10 10 L205 142 L400 10"
                      stroke="rgba(246, 208, 138, 0.28)"
                      strokeWidth="1"
                    />
                    <path
                      d="M10 250 L156 146 M400 250 L254 146"
                      stroke="rgba(246, 208, 138, 0.14)"
                      strokeWidth="1"
                    />
                  </svg>

                  <div className="absolute inset-x-0 top-7 text-center">
                    <span className="text-[10px] uppercase tracking-[0.38em] text-amber-200/55">
                      ZEN NEWTAB EDITION
                    </span>
                  </div>

                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative flex items-center justify-center">
                      <span className="absolute w-24 h-24 rounded-full bg-amber-400/20 blur-xl group-hover:bg-amber-300/35 transition-colors duration-500" />
                      <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 p-[2px] shadow-[0_8px_24px_rgba(217,119,6,0.45)] group-hover:shadow-[0_10px_32px_rgba(245,158,11,0.6)] transition-shadow">
                        <div className="w-full h-full rounded-full bg-gradient-to-br from-amber-500 via-amber-600 to-amber-900 flex items-center justify-center border border-amber-200/40">
                          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                            <path
                              d="M12 2.5L13.9 9.1L20.5 11L13.9 12.9L12 19.5L10.1 12.9L3.5 11L10.1 9.1L12 2.5Z"
                              fill="rgba(255, 245, 224, 0.92)"
                            />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="absolute inset-x-0 bottom-6 text-center">
                    <span className="font-serif text-sm tracking-[0.26em] text-amber-100/80">
                      生辰雅笺
                    </span>
                  </div>
                </div>
              </motion.button>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.6 }}
                className="mt-8 text-center space-y-2"
              >
                <p className="font-serif text-lg tracking-[0.2em] text-amber-100/95">
                  有一份专属星光待你启封
                </p>
                <p className="text-xs tracking-[0.24em] text-amber-200/55">
                  点击火漆印章开启今日祝福
                </p>
              </motion.div>
            </motion.div>
          )}

          {stage === 'celebration' && (
            <motion.div
              key="celebration"
              initial={{ opacity: 0, y: 26, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-h-[calc(100vh-7rem)] overflow-y-auto custom-scrollbar rounded-3xl border border-amber-200/20 bg-zinc-950/78 backdrop-blur-2xl shadow-[0_32px_80px_rgba(0,0,0,0.7)]"
            >
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div
                  onClick={handleWish}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleWish();
                    }
                  }}
                  className="md:col-span-5 relative h-56 sm:h-64 md:h-auto md:min-h-[450px] overflow-hidden cursor-pointer group"
                >
                  <img
                    src={cardArtUrl}
                    alt="生日烛光插画"
                    className="w-full h-full object-cover object-[50%_26%] md:object-center transition-transform duration-700 group-hover:scale-105"
                  />

                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    animate={
                      wished
                        ? { opacity: [0.2, 0.35, 0.2] }
                        : { opacity: [0.35, 0.6, 0.4, 0.55, 0.35] }
                    }
                    transition={{ duration: wished ? 4 : 2.6, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background: wished
                        ? 'radial-gradient(circle at 50% 24%, rgba(255, 241, 200, 0.28) 0%, transparent 55%)'
                        : 'radial-gradient(circle at 50% 24%, rgba(251, 191, 36, 0.28) 0%, transparent 52%)',
                    }}
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/15 to-transparent pointer-events-none" />

                  <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950/65 backdrop-blur-md border border-amber-200/20 text-xs text-amber-100/90">
                      <Flame
                        size={13}
                        className={wished ? 'text-amber-200/60' : 'text-amber-400'}
                      />
                      <span>{wished ? '心愿已寄往星河' : '轻触画面许下心愿'}</span>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-7 p-7 sm:p-10 md:p-11 flex flex-col justify-between relative">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span className="text-[11px] uppercase tracking-[0.32em] text-amber-300/70">
                        HAPPY BIRTHDAY
                      </span>
                      <button
                        type="button"
                        onClick={handleCycleWish}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs text-amber-200/65 hover:text-amber-100 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors"
                      >
                        <RefreshCw size={12} />
                        <span>换一笺寄语</span>
                      </button>
                    </div>

                    <motion.h1
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.1 }}
                      className="font-serif text-3xl sm:text-4xl font-semibold tracking-[0.14em] text-amber-50"
                    >
                      生日快乐
                    </motion.h1>

                    <div className="mt-4 mb-7 h-px w-24 bg-gradient-to-r from-amber-300/65 to-transparent" />

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={wishIndex}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.35 }}
                        className="space-y-4"
                      >
                        <div className="text-xs tracking-[0.22em] text-amber-200/55">
                          {activeWish.title}
                        </div>
                        {activeWish.lines.map((line, idx) => (
                          <motion.p
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.45, delay: 0.12 + idx * 0.14 }}
                            className="font-serif text-base sm:text-[17px] leading-relaxed text-zinc-200/90 tracking-wide"
                          >
                            {line}
                          </motion.p>
                        ))}
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.5, delay: 0.6 }}
                          className="pt-2 font-serif text-sm tracking-[0.24em] text-amber-300/90"
                        >
                          {activeWish.closing}
                        </motion.p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <div className="mt-9 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleWish}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-300/90 hover:bg-amber-200 text-zinc-950 font-medium text-xs tracking-widest transition-all shadow-[0_8px_24px_rgba(251,191,36,0.28)] active:scale-[0.98]"
                    >
                      <Sparkles size={14} />
                      <span>{wished ? '再许一个心愿' : '许下今年心愿'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDismiss}
                      className="px-6 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-zinc-100 text-xs tracking-widest transition-colors"
                    >
                      进入静谧空间
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
