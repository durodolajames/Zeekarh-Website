"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimBlock } from "@/components/motion/AnimBlock";
import type { Service } from "@/data/services";
import "@/components/services/services.css";

/**
 * The treatments menu (prototype: prototypes/zeekarh-services-redesign.html).
 * Everything is server-rendered first so the whole menu is in the HTML for
 * crawlers; this client layer adds the sticky section nav, smooth scroll and
 * scroll-spy. Real anchor links work without JS.
 */

const SIGNATURE_SLUG = "celestial-glow";
const NEW_CLIENT_SLUG = "new-client-consultation-treatment";

/** What the signature treatment is booked for — display-only, keyed by slug. */
const SIGNATURE_TREATS: Record<string, string[]> = {
  [SIGNATURE_SLUG]: ["Uneven texture", "Pigmentation", "Post-acne marks", "Fine lines"],
};

const SIGNATURE_NOTE =
  "Part of a structured skin programme — it\u2019s bookable once your skin has been assessed in a consultation, not as a walk-in.";

/** Short pill labels + section eyebrows for the owner's DB category names. */
const PILL_LABELS: Record<string, string> = {
  Consultation: "Consultations",
  Facials: "Facials",
  "Chemical Peels": "Chemical peels",
  "Micro Needling": "Microneedling",
  "Skin Tag Removal": "Skin tag removal",
};
const CAT_EYEBROWS: Record<string, string> = {
  Facials: "In the treatment room",
  "Chemical Peels": "Resurfacing",
  "Micro Needling": "Collagen induction",
  "Skin Tag Removal": "Minor procedures",
};
const CAT_BLURBS: Record<string, string> = {
  Facials: "Deep cleansing, hydration and glow — chosen on the day for what your skin actually needs.",
  "Chemical Peels": "Tone, texture and pigmentation — from gentle maintenance peels to the fully managed Cosmelan programme.",
  "Micro Needling": "Controlled micro-channels trigger your skin\u2019s own healing response — worked in courses, one session every few weeks.",
  "Skin Tag Removal": "Benign skin tags and DPN (dermatosis papulosa nigra), properly numbed before removal. The consultation is free.",
};

type MenuSection = { id: string; name: string; pill: string; eyebrow: string; blurb: string; items: Service[] };

function ClockIcon() {
  return (
    <svg viewBox="0 0 12 12" fill="none" strokeWidth="1.4" aria-hidden="true">
      <circle cx="6" cy="6" r="4.6" />
      <path d="M6 3.4v2.6l1.7 1" />
    </svg>
  );
}

function LeafMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.2" aria-hidden="true">
      <path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14Z" />
      <path d="M5 19 13 11" />
    </svg>
  );
}

/** Only local paths are safe for next/image; anything else falls back to the
 *  placeholder so a pasted external URL can never break the menu. */
function localImage(s: Service): string | undefined {
  return s.image && s.image.startsWith("/") ? s.image : undefined;
}

export function ServicesExplorer({ services }: { services: Service[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  const { consultations, sections, signature } = useMemo(() => {
    const groups = new Map<string, Service[]>();
    for (const s of services) {
      const arr = groups.get(s.category) ?? [];
      arr.push(s);
      groups.set(s.category, arr);
    }
    const sig = services.find((s) => s.slug === SIGNATURE_SLUG) ?? null;
    if (sig) {
      const own = groups.get(sig.category);
      if (own) {
        const rest = own.filter((s) => s.slug !== SIGNATURE_SLUG);
        if (rest.length > 0) groups.set(sig.category, rest);
        else groups.delete(sig.category);
      }
    }

    // Consultation band: the in-person "Start here" consult leads.
    const consults = [...(groups.get("Consultation") ?? [])].sort((a, b) =>
      Number(b.slug === NEW_CLIENT_SLUG) - Number(a.slug === NEW_CLIENT_SLUG),
    );
    groups.delete("Consultation");

    const sectionsOut: MenuSection[] = [...groups.entries()].map(([name, items], i) => ({
      id: `sec-cat-${i}`,
      name,
      pill: PILL_LABELS[name] ?? name,
      eyebrow: CAT_EYEBROWS[name] ?? "Treatments",
      blurb: CAT_BLURBS[name] ?? "",
      items,
    }));
    return { consultations: consults, sections: sectionsOut, signature: sig };
  }, [services]);

  // Scroll-spy: highlight the pill of the section currently in view.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !("IntersectionObserver" in window)) return;
    const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a[data-section]"));
    const secs = links
      .map((a) => document.getElementById(a.dataset.section ?? ""))
      .filter((el): el is HTMLElement => Boolean(el));
    if (secs.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        }
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    secs.forEach((sec) => io.observe(sec));
    return () => io.disconnect();
  }, [services]);

  // Smooth scroll for the pill links (plain anchors already work without JS).
  const onNavClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-section]");
    if (!a) return;
    const target = document.getElementById(a.dataset.section ?? "");
    if (!target) return;
    e.preventDefault();
    setActiveId(a.dataset.section ?? null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const pill = (id: string, label: string, count: number) => (
    <a key={id} href={`#${id}`} data-section={id} aria-current={activeId === id || undefined}>
      {label} <span className="n">{count}</span>
    </a>
  );

  return (
    <>
      {/* Hero */}
      <section className="svcs-hero">
        <span className="svcs-hero-ring" style={{ width: 420, height: 420, right: -130, top: -140 }} />
        <span className="svcs-hero-ring" style={{ width: 260, height: 260, right: 40, top: -180, borderColor: "rgba(245,222,200,0.08)" }} />
        <div className="svcs-hero-inner">
          <h1 className="fade-up visible">Treatments for every skin story.</h1>
          <p className="svcs-hero-sub fade-up visible d1">
            Every treatment is customised to your skin profile, concerns, and goals — this is the
            full menu, with honest prices and durations.
          </p>
        </div>
      </section>

      {/* Sticky section nav */}
      <nav className="svcs-menunav" ref={navRef} aria-label="Menu sections">
        <div className="svcs-menunav-row" onClick={onNavClick}>
          {consultations.length > 0 && pill("sec-start", "Consultations", consultations.length)}
          {sections.map((sec) => pill(sec.id, sec.pill, sec.items.length))}
          {signature && pill("sec-signature", "Signature", 1)}
        </div>
      </nav>

      {/* Start here: the two consultations */}
      {consultations.length > 0 && (
        <section className="svcs-start" id="sec-start" aria-labelledby="svcs-start-h">
          <div className="svcs-start-inner">
            <AnimBlock className="svcs-start-head">
              <p className="svcs-eyebrow">Every plan starts here</p>
              <h2 id="svcs-start-h">Start with a consultation</h2>
              <p>
                Two ways in — in the room or from your sofa. Both end with a plan written for your
                skin, not a fixed package.
              </p>
            </AnimBlock>
            <div className="svcs-consult-grid">
              {consultations.map((s, i) => (
                <AnimBlock key={s.slug} delay={`d${i + 1}` as "d1" | "d2"}>
                  <Link href={`/book?service=${s.slug}`} className="svcs-consult-card" aria-label={`${s.title} — book this consultation`}>
                    <span className="svcs-consult-photo">
                      {localImage(s) ? (
                        <Image src={localImage(s)!} alt="" fill sizes="(max-width: 820px) 100vw, 440px" />
                      ) : (
                        <span className="svcs-row-thumb-ph" style={{ position: "absolute", inset: 0 }}><LeafMark /></span>
                      )}
                    </span>
                    <span className="svcs-consult-body">
                      <span className="svcs-chiprow">
                        {s.tag && <span className="svcs-chip">{s.tag}</span>}
                        {s.slug !== NEW_CLIENT_SLUG && <span className="svcs-chip">£20 back as credit</span>}
                      </span>
                      <span className="svcs-consult-top">
                        <h3>{s.title}</h3>
                        <span className="svcs-consult-price">{s.price}</span>
                      </span>
                      <span className="svcs-consult-desc">{s.description}</span>
                      <span className="svcs-consult-foot">
                        <span className="svcs-row-dur"><ClockIcon /> {s.duration}</span>
                        <span className="svcs-consult-go">Book this consultation</span>
                      </span>
                    </span>
                  </Link>
                </AnimBlock>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* The menu: one bookable section per category */}
      <div className="svcs-menu">
        <div className="svcs-menu-inner">
          {sections.map((sec) => (
            <section className="svcs-cat" id={sec.id} key={sec.id} aria-labelledby={`${sec.id}-h`}>
              <AnimBlock className="svcs-cat-head">
                <div>
                  <p className="svcs-eyebrow">{sec.eyebrow}</p>
                  <h2 id={`${sec.id}-h`}>{sec.name}</h2>
                  <p className="svcs-count">{sec.items.length} {sec.items.length === 1 ? "treatment" : "treatments"}</p>
                </div>
                {sec.blurb && <p className="svcs-cat-desc">{sec.blurb}</p>}
              </AnimBlock>
              {sec.items.map((s) => (
                <AnimBlock key={s.slug}>
                  {/* Whole row leads to the treatment page; the stretched link
                      sits under the content and the Book button stays on top. */}
                  <div className="svcs-row">
                    <Link href={`/services/${s.slug}`} className="svcs-row-link" aria-label={`${s.title} — see full details`} />
                    {localImage(s) ? (
                      <span className="svcs-row-thumb">
                        <Image src={localImage(s)!} alt="" fill sizes="76px" style={{ objectFit: "cover" }} />
                      </span>
                    ) : (
                      <span className="svcs-row-thumb svcs-row-thumb-ph" aria-hidden="true"><LeafMark /></span>
                    )}
                    <div className="svcs-row-main">
                      <div className="svcs-row-titleline">
                        <span className="svcs-row-title">{s.title}</span>
                        {s.tag && <span className="svcs-chip">{s.tag}</span>}
                      </div>
                      {s.description && <p className="svcs-row-essence">{s.description}</p>}
                    </div>
                    <span className="svcs-row-meta">
                      <span className="svcs-row-dur"><ClockIcon /> {s.duration}</span>
                      <span className="svcs-row-price">{s.price}</span>
                    </span>
                    <Link href={`/book?service=${s.slug}`} className="svcs-row-book">Book</Link>
                  </div>
                </AnimBlock>
              ))}
            </section>
          ))}

          <AnimBlock>
            <p className="svcs-menu-note">
              <svg viewBox="0 0 12 12" fill="none" strokeWidth="1.3" aria-hidden="true">
                <circle cx="6" cy="6" r="4.6" />
                <path d="M6 5.2v.9l1.4 1" />
              </svg>
              <span>
                &ldquo;From&rdquo; prices depend on the area treated or the course length — your
                consultation confirms the exact figure before anything is booked.
              </span>
            </p>
          </AnimBlock>
        </div>
      </div>

      {/* The signature */}
      {signature && (
        <section className="svcs-signature" id="sec-signature" aria-labelledby="svcs-signature-h">
          <svg className="svcs-sig-constellation" viewBox="0 0 420 520" fill="none" aria-hidden="true">
            <g stroke="rgba(245,222,200,0.28)" strokeWidth="1">
              <path d="M60 90 L150 150 L235 120 L320 190 L360 300 L300 410 L190 430 L110 350 L130 240 Z" />
              <path d="M150 150 L190 430" opacity="0.4" />
              <path d="M235 120 L300 410" opacity="0.35" />
            </g>
            <g fill="rgba(245,222,200,0.55)">
              <circle cx="60" cy="90" r="2.5" /><circle cx="150" cy="150" r="1.8" />
              <circle cx="235" cy="120" r="2.8" /><circle cx="320" cy="190" r="1.8" />
              <circle cx="360" cy="300" r="2.4" /><circle cx="300" cy="410" r="1.6" />
              <circle cx="190" cy="430" r="2.6" /><circle cx="110" cy="350" r="1.7" />
              <circle cx="130" cy="240" r="2" />
            </g>
            <g stroke="rgba(245,222,200,0.18)" strokeWidth="1">
              <circle cx="235" cy="120" r="26" />
              <circle cx="190" cy="430" r="34" />
            </g>
          </svg>
          <div className="svcs-signature-inner">
            <AnimBlock>
              <p className="svcs-eyebrow svcs-sig-eyebrow">
                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.1" aria-hidden="true">
                  <path d="M7 1.5l1.5 4 4.2.2-3.3 2.6 1.2 4.1L7 9.9l-3.6 2.5 1.2-4.1L1.3 5.7l4.2-.2z" />
                </svg>
                The signature
              </p>
              <h2 id="svcs-signature-h">{signature.title}</h2>
              <p className="svcs-sig-desc">{signature.description}</p>
              <div className="svcs-chiprow">
                {(SIGNATURE_TREATS[signature.slug] ?? []).map((t) => (
                  <span key={t} className="svcs-chip svcs-chip-dark">{t}</span>
                ))}
              </div>
            </AnimBlock>
            <AnimBlock delay="d1">
              <div className="svcs-sig-photo">
                {localImage(signature) ? (
                  <Image src={localImage(signature)!} alt="" fill sizes="(max-width: 860px) 100vw, 340px" style={{ objectFit: "cover" }} />
                ) : (
                  <LeafMark />
                )}
              </div>
              <p className="svcs-sig-meta">
                <span className="svcs-sig-price">{signature.price}</span>
                <span className="svcs-sig-dur">{signature.duration} per session</span>
              </p>
              <p className="svcs-sig-note">{SIGNATURE_NOTE}</p>
              <Link href={`/book?service=${NEW_CLIENT_SLUG}`} className="svcs-sig-cta">
                Book a consultation first
              </Link>
              <Link href={`/services/${signature.slug}`} className="svcs-sig-alt">
                Read the full details
              </Link>
            </AnimBlock>
          </div>
        </section>
      )}
    </>
  );
}
