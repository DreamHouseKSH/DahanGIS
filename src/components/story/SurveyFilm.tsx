'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './SurveyFilm.module.css';

function play(video: HTMLVideoElement) {
  if (!video.hasAttribute('src')) {
    video.src = window.matchMedia('(max-width: 640px)').matches
      ? '/media/survey-loop-640.mp4'
      : '/media/survey-loop-1280.mp4';
  }
  video.muted = true;
  // Keep the poster and manual start available if the browser blocks autoplay.
  void video.play().catch(() => {});
}

export default function SurveyFilm() {
  const player = useRef<HTMLVideoElement>(null);
  const optedOut = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const video = player.current;
    // Leave the static poster in place on browsers without viewport detection.
    if (!video || typeof IntersectionObserver !== 'function') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let inView = false;
    optedOut.current = motion.matches || !!connection?.saveData;
    const sync = () => {
      if (inView && !document.hidden && !optedOut.current) play(video);
      else video.pause();
    };
    const preference = () => {
      if (motion.matches) {
        optedOut.current = true;
        sync();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', preference);
    setAvailable(true);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', preference);
      video.pause();
    };
  }, []);

  return <>
    <video ref={player} className={styles.film} muted loop playsInline preload="none"
      poster="/media/survey-loop.webp" aria-hidden="true" tabIndex={-1}
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => setAvailable(false)} />
    {available && <button type="button" className={styles.toggle}
      aria-label={playing ? '배경 영상 일시정지' : '배경 영상 재생'}
      onClick={() => {
        const video = player.current;
        if (!video) return;
        optedOut.current = !video.paused;
        if (video.paused) play(video);
        else video.pause();
      }}>
      <i className={playing ? 'bi bi-pause-fill' : 'bi bi-play-fill'} aria-hidden="true" />
    </button>}
  </>;
}
