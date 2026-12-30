import type { ReactNode } from "react";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import "./editorial.css";

function DecorativeHeroCircles() {
  return (
    <>
      <div className="hero-bg-circle" style={{ width: 420, height: 420, right: -120, top: -120, zIndex: 0 }} />
      <div className="hero-bg-circle" style={{ width: 240, height: 240, left: -60, bottom: 40, zIndex: 0 }} />
    </>
  );
}

export type EditorialCta = { label: string; href: string };

/**
 * Shared shell for the long-form editorial pages (privacy, terms, 404):
 * dark hero, floating card with the logo mark, optional CTA buttons.
 */
export function EditorialShell({
  eyebrow,
  title,
  intro,
  children,
  cta,
  secondaryCta,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
  cta?: EditorialCta;
  /** Rendered left of the primary CTA (e.g. a client-side "Go back" button). */
  secondaryCta?: ReactNode;
}) {
  return (
    <section className="editorial-page">
      <div className="editorial-hero">
        <DecorativeHeroCircles />
        <div className="editorial-hero-inner">
          <p className="editorial-eyebrow">{eyebrow}</p>
          <h1 className="editorial-title">{title}</h1>
          <p className="editorial-intro">{intro}</p>
        </div>
      </div>

      <div className="editorial-card-wrap">
        <div className="editorial-card">
          <div className="editorial-card-header">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.svg" alt="" aria-hidden="true" className="editorial-mark" width={70} height={70} />
          </div>
          <div className="editorial-card-body">
            <div className="editorial-rich">{children}</div>
          </div>
          {cta || secondaryCta ? (
            <div className="editorial-cta">
              {secondaryCta}
              {cta && (
                <Link href={cta.href} className="editorial-btn">
                  {cta.label}
                </Link>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** Convenience for the paragraph blocks the legal pages are made of. */
export function EditorialParagraph({ children, delay }: { children: ReactNode; delay?: "d1" | "d2" | "d3" | "d4" }) {
  return (
    <AnimBlock delay={delay}>
      <p>{children}</p>
    </AnimBlock>
  );
}
