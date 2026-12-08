"use client";

import { useEffect, useRef, useState } from "react";

const poster = "/catalog/home-hero.jpg";

export default function HeroFilm() {
  const filmRef = useRef<HTMLVideoElement>(null);
  const [canPause, setCanPause] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const film = filmRef.current;
    if (!film) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncPlayback = () => {
      if (motion.matches) {
        film.pause();
      } else {
        film.play().catch((error: DOMException) => {
          if (error.name !== "AbortError") setFailed(true);
        });
      }
    };

    film.muted = true;
    syncPlayback();
    motion.addEventListener("change", syncPlayback);
    return () => motion.removeEventListener("change", syncPlayback);
  }, []);

  function togglePlayback() {
    const film = filmRef.current;
    if (!film) return;

    if (film.paused) {
      film.play().catch((error: DOMException) => {
        if (error.name !== "AbortError") setFailed(true);
      });
    } else {
      film.pause();
    }
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${poster})` }}
      />
      <video
        ref={filmRef}
        src="/videos/hero-film.mp4"
        poster={poster}
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
        hidden={failed}
        // With a square crop of the 16:9 film, this places source x=65% at the center.
        className="absolute inset-0 size-full object-cover object-[84.3%_center] motion-reduce:hidden md:object-center"
        onPlaying={() => {
          setCanPause(true);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      {canPause && !failed && (
        <button
          type="button"
          aria-label={playing ? "Pause hero film" : "Play hero film"}
          onClick={togglePlayback}
          className="absolute right-4 bottom-4 z-10 grid size-11 place-items-center rounded-full bg-ink/70 text-white hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-4 motion-reduce:hidden"
        >
          <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
        </button>
      )}
    </>
  );
}
