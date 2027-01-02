"use client";

import { useEffect, useRef, useState } from "react";

export type PillCategory = { slug: string; name: string };

/** scrollIntoView behaviour that honours prefers-reduced-motion. */
const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/**
 * Horizontally-scrolling category pill row (hidden scrollbar, snap) with the
 * reference app's Fresha-style round "all categories" button pinned to the
 * right edge: it opens a dropdown listing every filter, so nothing is
 * reachable only by discovering that the row scrolls sideways. Ported from
 * homemade-piercings, restyled to Zeekarh tokens in booking.css (bk-* classes
 * — this repo has no Tailwind).
 */
export function CategoryPillBar({ items, activeSlug, onSelect }: {
  items: PillCategory[];
  activeSlug: string;
  onSelect: (slug: string) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  // Close on outside pointerdown; Escape closes and returns focus to the toggle.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Keep the pressed pill fully in view — after a pick and whenever the
  // active category is set from outside (mount included).
  useEffect(() => {
    rowRef.current
      ?.querySelector<HTMLElement>(`[data-slug="${activeSlug}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center", behavior: scrollBehavior() });
  }, [activeSlug]);

  const pick = (slug: string) => {
    onSelect(slug);
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="bk-pillwrap">
      <div ref={rowRef} className="bk-pills" role="group" aria-label="Filter treatments">
        {items.map((c) => (
          <button
            key={c.slug}
            type="button"
            data-slug={c.slug}
            className="bk-pill"
            aria-pressed={activeSlug === c.slug}
            onClick={() => onSelect(c.slug)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Round all-categories button on a right-edge gradient fade */}
      <div className="bk-cat-fade">
        <button
          ref={toggleRef}
          type="button"
          className="bk-cat-all"
          aria-label="All categories"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
        </button>
      </div>

      {open && (
        <div className="bk-cat-menu">
          {items.map((c) => {
            const active = activeSlug === c.slug;
            return (
              <button key={c.slug} type="button" aria-pressed={active} onClick={() => pick(c.slug)}>
                <span>{c.name}</span>
                <svg
                  width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                  style={{ visibility: active ? "visible" : "hidden" }} aria-hidden="true"
                >
                  <path d="M5 13l4 4 10-11" />
                </svg>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
