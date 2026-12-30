"use client";

import { useState } from "react";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { FAQS } from "@/data/faqs";

/** Accordion. Answers are in the server HTML (and FAQPage schema); JS only toggles. */
export function Faq() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <section className="faq-strip">
      <div className="faq-inner">
        <div className="faq-header">
          <AnimBlock>
            <p className="section-eyebrow" style={{ color: "rgba(245,222,200,0.3)" }}>
              Questions answered
            </p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h2 className="consult-h2" style={{ fontSize: "clamp(1.6rem,3vw,2.4rem)" }}>
              Everything you need to know.
            </h2>
          </AnimBlock>
        </div>
        <div className="faq-list">
          {FAQS.map((f, i) => {
            const open = openFaq === i;
            return (
              <AnimBlock key={f.q} delay={`d${(i % 5) + 1}` as "d1" | "d2" | "d3" | "d4" | "d5"}>
                <div className={`faq-item${open ? " open" : ""}`}>
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={open}
                    aria-controls={`faq-answer-${i}`}
                    onClick={() => setOpenFaq(open ? null : i)}
                  >
                    <span className="faq-q-text">{f.q}</span>
                    <span className="faq-icon" aria-hidden="true">
                      {open ? "−" : "+"}
                    </span>
                  </button>
                  <p id={`faq-answer-${i}`} className="faq-a">
                    {f.a}
                  </p>
                </div>
              </AnimBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}
