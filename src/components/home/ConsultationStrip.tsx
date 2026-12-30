import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { CONSULTATION } from "@/data/home";

/** "Start here" — the virtual consultation pitch and fees. */
export function ConsultationStrip() {
  return (
    <section className="consult-strip">
      <div className="consult-inner">
        <AnimBlock>
          <p className="section-eyebrow" style={{ color: "rgba(245,222,200,0.3)" }}>
            Start here
          </p>
        </AnimBlock>
        <AnimBlock>
          <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", margin: "1.4rem 0" }}>
            <div style={{ flex: 1, height: 1, background: "rgba(245,222,200,0.15)" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.svg" alt="" aria-hidden="true" style={{ width: 60, height: 60, opacity: 0.55, flexShrink: 0 }} />
            <div style={{ flex: 1, height: 1, background: "rgba(245,222,200,0.15)" }} />
          </div>
        </AnimBlock>
        <AnimBlock delay="d1">
          <h2 className="consult-h2">Your skin deserves expert attention.</h2>
        </AnimBlock>
        <AnimBlock delay="d2">
          <p className="consult-sub">
            Begin your skincare journey with a virtual consultation. A comprehensive, personalised session designed
            to understand your skin deeply and set you on the right path.
          </p>
        </AnimBlock>
        <AnimBlock delay="d3">
          <div className="pricing-row">
            {CONSULTATION.pricing.map((p) => (
              <div key={p.label} className="price-chip">
                {/* Local copy of the flagcdn SVGs the old site hot-linked. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="price-flag"
                  src={`/images/flag-${p.code}.svg`}
                  alt=""
                  width={28}
                  height={14}
                  style={{ borderRadius: 3, display: "block" }}
                />
                <span className="price-currency">{p.label}</span>
                <span className="price-val">{p.val}</span>
              </div>
            ))}
          </div>
        </AnimBlock>
        <AnimBlock delay="d4">
          <div className="consult-features">
            {CONSULTATION.features.map((f) => (
              <div key={f} className="consult-feat">
                <div className="feat-dot" />
                {f}
              </div>
            ))}
          </div>
        </AnimBlock>
        <AnimBlock delay="d5">
          <Link className="btn-solid" href="/contact">
            Book your consultation
          </Link>
          <p className="consult-note">{CONSULTATION.creditNote}</p>
        </AnimBlock>
      </div>
    </section>
  );
}
