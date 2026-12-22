import { useEffect } from 'react';
import dayjs from 'dayjs';
import { useStore } from '../store/useStore';

const resolveBirthdayBgUrl = (): string => {
  const runtime = typeof chrome !== 'undefined' ? chrome.runtime : undefined;
  return runtime?.getURL ? runtime.getURL('birthday-scene.jpg') : '/birthday-scene.jpg';
};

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
    setBackgroundImage,
  } = useStore();

  useEffect(() => {
    const restoreBackground = () => {
      setIsBirthdayMode(false);
      if (preBirthdayBackground) {
        if (preBirthdayBackground.source === 'local') {
          useStore.getState().applyLocalImage();
        } else {
          setBackgroundImage(preBirthdayBackground.image);
        }
        setPreBirthdayBackground(null);
      }
    };

    if (birthday && birthday !== 'skip') {
      const today = dayjs().format('MM-DD');
      const todayFull = dayjs().format('YYYY-MM-DD');

      if (birthday === today) {
        if (!isBirthdayMode) {
          setPreBirthdayBackground({ image: backgroundImage, source: backgroundImageSource });
          setIsBirthdayMode(true);

          if (lastGreetingDate !== todayFull) {
            onShowGreeting();
          }

          const sceneUrl = resolveBirthdayBgUrl();
          if (!generatedBirthdayImage || generatedBirthdayImage.includes('trae.ai')) {
            setGeneratedBirthdayImage(sceneUrl);
          }
          setBackgroundImage(sceneUrl);
        }
      } else if (isBirthdayMode) {
        restoreBackground();
      }
    } else if (isBirthdayMode) {
      restoreBackground();
    }
  }, [
    birthday,
    isBirthdayMode,
    generatedBirthdayImage,
    preBirthdayBackground,
    backgroundImage,
    backgroundImageSource,
    lastGreetingDate,
    onShowGreeting,
    setBackgroundImage,
    setGeneratedBirthdayImage,
    setIsBirthdayMode,
    setPreBirthdayBackground,
  ]);
}
