import { useEffect } from 'react';
import dayjs from 'dayjs';
import { useStore } from '../store/useStore';
import { useToastStore } from '../store/useToastStore';

export function useBirthdayMode(onShowGreeting: () => void) {
    const {
        birthday,
        isBirthdayMode,
        setIsBirthdayMode,
        generatedBirthdayImage,
        setGeneratedBirthdayImage,
        preBirthdayBackground,
        setPreBirthdayBackground,
        lastGreetingDate,
        backgroundImage,
        backgroundImageSource,
        setBackgroundImage
    } = useStore();
    const { addToast } = useToastStore();

    useEffect(() => {
        // Birthday Check
        if (birthday && birthday !== 'skip') {
            const today = dayjs().format('MM-DD');
            const todayFull = dayjs().format('YYYY-MM-DD');

            if (birthday === today) {
                // Check if we should show greeting on mount/update
                if (!isBirthdayMode) {
                    setPreBirthdayBackground({ image: backgroundImage, source: backgroundImageSource });
                    setIsBirthdayMode(true);
                    
                    // Only show greeting if it hasn't been shown today
                    if (lastGreetingDate !== todayFull) {
                        onShowGreeting();
                    }
                    
                    if (!generatedBirthdayImage) {
                        const prompt = "warm birthday party atmosphere, birthday cake with candles, colorful balloons, soft golden lighting, cozy living room, photorealistic, 8k resolution, cinematic composition, celebrating life, no text";
                        const url = `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encodeURIComponent(prompt)}&image_size=landscape_16_9`;
                        setGeneratedBirthdayImage(url);
                        setBackgroundImage(url);
                        addToast({ type: 'info', message: '正在为您生成专属生日背景...' });
                    } else {
                        setBackgroundImage(generatedBirthdayImage);
                    }
                }
            } else {
                if (isBirthdayMode) {
                    setIsBirthdayMode(false);
                    if (preBirthdayBackground) {
                        if (preBirthdayBackground.source === 'local') {
                            useStore.getState().applyLocalImage();
                        } else {
                            setBackgroundImage(preBirthdayBackground.image);
                        }
                        setPreBirthdayBackground(null);
                    }
                }
            }
        } else {
            if (isBirthdayMode) {
                setIsBirthdayMode(false);
                if (preBirthdayBackground) {
                    if (preBirthdayBackground.source === 'local') {
                        useStore.getState().applyLocalImage();
                    } else {
                        setBackgroundImage(preBirthdayBackground.image);
                    }
                    setPreBirthdayBackground(null);
                }
            }
        }
    }, [birthday, isBirthdayMode, generatedBirthdayImage, preBirthdayBackground, backgroundImage, backgroundImageSource, lastGreetingDate]);
}