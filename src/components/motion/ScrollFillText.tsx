"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./scroll-fill.css";

const LINES = [
  "Your skin is the first thing people notice.",
  "Taking care of it is not vanity,",
  "it's confidence, self-love,",
  "and long-term value.",
];

/**
 * Scroll-scrubbed text fill (GSAP ScrollTrigger). The dark overlay starts
 * fully clipped in CSS, so without JS the faint base text remains readable.
 */
export function ScrollFillText() {
  const sectionRef = useRef<HTMLElement>(null);
  const fillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const fillEls = fillRefs.current.filter(Boolean) as HTMLSpanElement[];
    if (!sectionEl || fillEls.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fillEls.forEach((el) => {
        el.style.clipPath = "inset(0 0% 0 0)";
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.set(fillEls, { clipPath: "inset(0 100% 0 0)" });

      gsap.timeline({
        scrollTrigger: {
          trigger: sectionEl,
          start: "top 80%",
          end: "bottom 20%",
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      }).to(fillEls, {
        clipPath: "inset(0 0% 0 0)",
        ease: "none",
        stagger: 0.32,
        duration: 1,
      });

      ScrollTrigger.refresh();
    }, sectionEl);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} style={{ background: "#F5DEC8" }}>
      <div className="scroll-fill-section">
        <div className="scroll-fill-wrap">
          {LINES.map((line, index) => (
            <div key={line} className="scroll-fill-stage">
              <span className="scroll-fill-line">
                <span className="scroll-fill-base">{line}</span>
                <span
                  ref={(element) => {
                    fillRefs.current[index] = element;
                  }}
                  className="scroll-fill-overlay"
                  aria-hidden="true"
                >
                  {line}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
