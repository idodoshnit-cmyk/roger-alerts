'use client';
import { useState } from 'react';
import { Play } from './icons';

/** Nothing is fetched from the video host until the visitor presses play. */
export default function VideoCard({ title, src, n }: { title: string; src: string; n: number }) {
  const [on, setOn] = useState(false);
  return (
    <article className="video">
      <div className="video__frame">
        {on ? (
          <video controls autoPlay playsInline preload="metadata" aria-label={title}><source src={src} type="video/mp4" />הדפדפן אינו תומך בניגון וידאו. <a href={src}>להורדת הסרטון</a></video>
        ) : (
          <button type="button" className="video__play" onClick={() => setOn(true)} aria-label={`סרטון ${String(n).padStart(2, '0')} — ניגון: ${title}`}>
            <span className="ring"><Play /></span>
            <span className="n num">סרטון {String(n).padStart(2, '0')}</span>
          </button>
        )}
      </div>
      <h2>{title}</h2>
    </article>
  );
}
