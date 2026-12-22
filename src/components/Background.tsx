import { useStore } from '../store/useStore';
import { useEffect, useState, useRef } from 'react';
import { getVideoFromDB, getImageFromDB } from '../lib/db';

const UNSPLASH_COLLECTIONS = [
  '1053828',
  '3330448',
  '1319040',
];

export const Background = () => {
  const { backgroundType, backgroundImage, videoTimestamp, backgroundImageSource, imageTimestamp, isBirthdayMode } = useStore();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [localImageUrl, setLocalImageUrl] = useState<string | null>(null);
  const [randomBgUrl, setRandomBgUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (backgroundType === 'video') {
      getVideoFromDB().then((url) => {
        if (url) {
            setVideoUrl(url);
        }
      });
    } else {
        setVideoUrl(null);
    }
  }, [backgroundType, videoTimestamp]);

  useEffect(() => {
      if (backgroundType === 'image' && backgroundImageSource === 'local') {
          getImageFromDB().then(url => {
              if (url) setLocalImageUrl(url);
              else setLocalImageUrl(null);
          });
      } else {
          setLocalImageUrl(null);
      }
  }, [backgroundType, backgroundImageSource, imageTimestamp]);

  useEffect(() => {
    if (backgroundType === 'image' && backgroundImageSource === 'url' && !backgroundImage) {
      const collection = UNSPLASH_COLLECTIONS[Math.floor(Math.random() * UNSPLASH_COLLECTIONS.length)];
      setRandomBgUrl(`https://source.unsplash.com/collection/${collection}/1920x1080`);
    } else {
      setRandomBgUrl(null);
    }
  }, [backgroundType, backgroundImageSource, backgroundImage]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onVisible = () => {
      if (document.hidden) { video.pause(); }
      else { video.play().catch(() => {}); }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [videoUrl, isBirthdayMode]);

  const [videoFailed, setVideoFailed] = useState(false);

  const birthdaySceneUrl =
    typeof chrome !== 'undefined' && chrome.runtime?.getURL
      ? chrome.runtime.getURL('birthday-scene.jpg')
      : '/birthday-scene.jpg';
  const birthdayVideoUrl =
    typeof chrome !== 'undefined' && chrome.runtime?.getURL
      ? chrome.runtime.getURL('birthday-video.mp4')
      : '/birthday-video.mp4';

  const displayImageUrl = localImageUrl || backgroundImage || randomBgUrl;

  const videoStyle: React.CSSProperties = {
    willChange: 'transform',
    transform: 'translateZ(0)',
  };

  return (
    <div className="fixed inset-0 -z-10 bg-black overflow-hidden h-screen w-screen">
      {isBirthdayMode ? (
        videoFailed ? (
          <img
            src={birthdaySceneUrl}
            alt="Birthday Background"
            className="w-full h-full object-cover"
          />
        ) : (
          <video
            ref={videoRef}
            src={birthdayVideoUrl}
            poster={birthdaySceneUrl}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onError={() => setVideoFailed(true)}
            className="w-full h-full object-cover"
            style={videoStyle}
          />
        )
      ) : (
        <>
            {backgroundType === 'image' && displayImageUrl && (
                <img
                src={displayImageUrl}
                alt="Background"
                className="w-full h-full object-cover transition-opacity duration-700 ease-in-out"
                loading="lazy"
                />
            )}
            
            {backgroundType === 'video' && videoUrl && (
                <video
                    ref={videoRef}
                    src={videoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="auto"
                    className="w-full h-full object-cover"
                    style={videoStyle}
                />
            )}
        </>
      )}

      {/* Overlay for readability */}
      <div className="absolute inset-0 bg-black/30 pointer-events-none" />
    </div>
  );
};
