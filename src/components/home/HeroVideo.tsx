"use client";

import { useEffect, useRef } from "react";

/**
 * Hero background video. Kept as its own client island so the rest of the
 * hero (headline, CTAs) stays server-rendered with a pure-CSS entrance.
 *
 * React sets `muted` as a DOM property rather than an attribute, so the
 * server-rendered markup lacks it and some browsers refuse autoplay until we
 * set it here and nudge play().
 *
 * TODO (asset task): /videos/video.webm is 20 MB with no poster or H.264
 * fallback. Compress to ~2–4 MB and add an MP4 + poster frame (needs ffmpeg).
 */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    video.play().catch(() => {
      // Autoplay blocked (e.g. Low Power Mode): the dark gradient overlay
      // behind the headline is the fallback.
    });
  }, []);

  return (
    <video ref={ref} className="hero-video" autoPlay muted loop playsInline preload="auto" aria-hidden="true">
      <source src="/videos/video.webm" type="video/webm" />
    </video>
  );
}
