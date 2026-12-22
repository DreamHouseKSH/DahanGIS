'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import styles from './SurveyFilm.module.css';

const film = '/media/aerial-survey.mp4';
const poster = '/media/aerial-survey.webp';

export default function SurveyFilm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  return <>
    <a className={styles.preview} href={film} aria-haspopup="dialog"
      aria-label="항공사진측량 홍보영상 재생, 34초"
      onClick={(event) => {
        const modal = dialog.current;
        const video = player.current;
        if (!modal?.showModal || !video || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setFailed(false);
        modal.showModal();
        video.src = film;
        void video.play().catch(() => {
          // The native play button remains available when autoplay is blocked.
          if (modal.open && video.error) setFailed(true);
        });
      }}>
      <Image src={poster} alt="" width={960} height={540} unoptimized />
      <span className={styles.caption}>
        <i className="bi bi-play-fill" aria-hidden="true" />
        <span>홍보영상 보기</span>
        <small>00:34</small>
      </span>
    </a>
    <dialog ref={dialog} className={styles.modal} aria-labelledby="film-title" data-survey-film
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onClose={() => {
        const video = player.current;
        if (!video) return;
        video.pause();
        video.removeAttribute('src');
        video.load();
      }}>
      <div className={styles.bar}>
        <strong id="film-title">항공사진측량</strong>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="홍보영상 닫기">
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
      </div>
      <video ref={player} controls playsInline preload="none" poster={poster}
        aria-label="항공사진 중첩 촬영부터 한 장의 정사영상 집성까지"
        onError={() => { if (dialog.current?.open) setFailed(true); }} />
      <div className={styles.note}>
        {failed ? <span role="alert">영상을 재생할 수 없습니다. <a href={film}>MP4 파일 열기</a></span>
          : '항공사진을 겹쳐 찍어 한 장의 정사영상으로 만드는 과정을 AI 이미지로 재현했습니다.'}
      </div>
    </dialog>
  </>;
}
