"use client";

import { useEffect, useRef, useState } from "react";
import "./loader.css";

/**
 * Brand splash. Changes from the Vite build:
 *  - plays once per browser session, not on every hard load;
 *  - ships in the static HTML (so it never flashes the page underneath first)
 *    but sits above content that is already there — crawlers and no-JS
 *    visitors get the page, not an empty screen;
 *  - never intercepts clicks (pointer-events: none);
 *  - skipped entirely for prefers-reduced-motion.
 */
export function LoadingScreen() {
  const [phase, setPhase] = useState<"play" | "exit" | "done">("play");
  const [showCenterLogo, setShowCenterLogo] = useState(false);
  // Decided once per mount: React Strict Mode (dev) re-runs effects, and the
  // second pass would otherwise see the flag the first pass just wrote.
  const decision = useRef<"play" | "skip" | null>(null);

  useEffect(() => {
    if (decision.current === null) {
      let skip = false;
      try {
        skip = sessionStorage.getItem("zk-loader-done") === "1";
      } catch {
        // Storage blocked — treat as first visit.
      }
      if (!skip && window.matchMedia("(prefers-reduced-motion: reduce)").matches) skip = true;
      decision.current = skip ? "skip" : "play";
      if (!skip) {
        try {
          sessionStorage.setItem("zk-loader-done", "1");
        } catch {
          // ignore
        }
      }
    }

    if (decision.current === "skip") {
      setPhase("done");
      return;
    }

    const t1 = setTimeout(() => setPhase("exit"), 2200);
    const t2 = setTimeout(() => setPhase("done"), 3000);
    const t3 = setTimeout(() => setShowCenterLogo(true), 1000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      id="preloader"
      suppressHydrationWarning
      aria-hidden="true"
      className={`loader-wrap${phase === "exit" ? " exit" : ""}`}
      style={{ pointerEvents: "none" }}
    >
      <div className="loader-corner tl" />
      <div className="loader-corner tr" />
      <div className="loader-corner bl" />
      <div className="loader-corner br" />

      <div className="loader-ring-stage">
        <svg
          className="loader-ring-svg"
          width="110"
          height="110"
          viewBox="0 0 110 110"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="55" cy="55" r="50" stroke="rgba(245,222,200,0.08)" strokeWidth="0.5" strokeDasharray="3 6" />
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i * 360) / 8;
            return (
              <g key={i} transform={`rotate(${angle}, 55, 55)`}>
                <ellipse
                  cx="55"
                  cy="19"
                  rx="3.5"
                  ry="7"
                  fill={i % 2 === 0 ? "rgba(61,122,69,0.55)" : "rgba(245,222,200,0.12)"}
                />
              </g>
            );
          })}
          <circle cx="55" cy="55" r="22" stroke="rgba(61,122,69,0.2)" strokeWidth="0.5" />
          <circle cx="55" cy="55" r="3" fill="rgba(61,122,69,0.5)" />
          {Array.from({ length: 4 }).map((_, i) => {
            const angle = i * 90 + 45;
            return (
              <g key={i} transform={`rotate(${angle}, 55, 55)`}>
                <rect
                  x="53.5"
                  y="30"
                  width="3"
                  height="3"
                  fill="rgba(245,222,200,0.2)"
                  transform="rotate(45, 55, 31.5)"
                />
              </g>
            );
          })}
        </svg>

        {showCenterLogo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/images/logo.svg"
            alt=""
            aria-hidden="true"
            className={`loader-center-logo${showCenterLogo ? " show" : ""}`}
          />
        )}
      </div>

      <p className="loader-logo">Zeekarh Cosmetics</p>
      <p className="loader-tag">Med Spa · Leeds, UK</p>

      <div className="loader-bar-wrap">
        <div className="loader-bar-fill" />
      </div>
    </div>
  );
}
