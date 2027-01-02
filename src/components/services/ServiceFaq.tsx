"use client";

import { useState } from "react";

export type FaqItem = { id: string; question: string; answer: string };

/**
 * FAQ accordion for the treatment page. The answers are server-rendered
 * inside the markup (crawlable — the FAQPage JSON-LD mirrors them); this
 * only toggles the open class.
 */
export function ServiceFaq({ items }: { items: FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="svcsd-faqs">
      {items.map((f) => {
        const open = openId === f.id;
        return (
          <div key={f.id} className={`svcsd-faq${open ? " open" : ""}`}>
            <button
              type="button"
              className="svcsd-faq-q"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : f.id)}
            >
              <span>{f.question}</span>
              <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M7 2v10M2 7h10" />
              </svg>
            </button>
            <div className="svcsd-faq-a">
              <div>
                <p>{f.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
