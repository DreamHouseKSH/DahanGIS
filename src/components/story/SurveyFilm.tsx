'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './SurveyFilm.module.css';

const detailLabels = {
  ortho: '드론 촬영과 정사영상 집성',
  data: '건물 경계와 속성 구축',
  consult: 'GIS 사업 계획 수립',
  software: '공간 분석 대시보드',
  edu: 'GIS 교육 실습 예시',
} as const;

const filmLabels = {
  ...detailLabels,
  survey: '배경',
  about: '다한의 작업실',
  services: '공간정보 레이어',
  why: '정사영상 검수',
  process: '작업 과정',
  contact: 'GIFC타워 3D 위치 안내',
} as const;

type Film = keyof typeof filmLabels;

function play(video: HTMLVideoElement, film: Film) {
  if (!video.hasAttribute('src')) {
    const width = window.matchMedia('(max-width: 640px)').matches ? 640 : film in detailLabels ? 960 : 1280;
    video.src = `/media/${film}-loop-${width}.mp4`;
  }
  video.muted = true;
  // Keep the poster and manual start available if the browser blocks autoplay.
  void video.play().catch(() => {});
}

export default function SurveyFilm({ film = 'survey' }: { film?: Film }) {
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
      if (inView && !document.hidden && !optedOut.current) play(video, film);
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
  }, [film]);

  const content = <>
    <video ref={player} className={styles.film} muted loop playsInline preload="none"
      poster={`/media/${film}-loop.webp`} aria-hidden="true" tabIndex={-1}
      onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => setAvailable(false)} />
    {available && <button type="button" className={styles.toggle}
      aria-label={`${filmLabels[film]} 영상 ${playing ? '일시정지' : '재생'}`}
      onClick={() => {
        const video = player.current;
        if (!video) return;
        optedOut.current = !video.paused;
        if (video.paused) play(video, film);
        else video.pause();
      }}>
      <i className={playing ? 'bi bi-pause-fill' : 'bi bi-play-fill'} aria-hidden="true" />
    </button>}
  </>;
  return film === 'survey' ? content : <div className={film in detailLabels ? styles.detail : styles.chapter} data-film={film}>{content}</div>;
}
