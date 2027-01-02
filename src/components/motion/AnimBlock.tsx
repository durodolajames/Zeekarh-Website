"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

function useInView() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Reveal once: the element fades up the first time it enters the viewport
    // and is then left alone. The old observer mirrored isIntersecting in both
    // directions, which re-hid content every time it scrolled out — fast
    // scrollers saw blank patches and the closing CTAs rendered empty.
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.unobserve(entry.target);
        }
      },
      { threshold: 0, rootMargin: "0px 0px -40px 0px" },
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
    };
  }, []);
  return [ref, visible] as const;
}

/**
 * Fade-up on scroll. The children are server-rendered in the HTML; this only
 * toggles the `.visible` class, so crawlers and no-JS visitors (see the
 * <noscript> rule in the site layout) always get the content.
 */
export function AnimBlock({
  children,
  delay = "",
  className = "",
  style,
}: {
  children: ReactNode;
  delay?: "" | "d1" | "d2" | "d3" | "d4" | "d5";
  className?: string;
  style?: CSSProperties;
}) {
  const [ref, visible] = useInView();
  return (
    <div
      ref={ref}
      className={`fade-up${delay ? " " + delay : ""}${className ? " " + className : ""}${visible ? " visible" : ""}`}
      style={style}
    >
      {children}
    </div>
  );
}
