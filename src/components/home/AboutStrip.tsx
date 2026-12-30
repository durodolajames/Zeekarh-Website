import Image from "next/image";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { STATS } from "@/data/home";

export function AboutStrip() {
  return (
    <section className="about-strip">
      <div className="about-inner">
        <div>
          <AnimBlock>
            <p className="section-eyebrow">Who we are</p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h2 className="section-h2">Where expertise meets the art of skincare.</h2>
          </AnimBlock>
          <AnimBlock delay="d2">
            <p className="section-body">
              At Zeekarh Cosmetics, we excel in delivering professional skincare treatments and bespoke facials
              tailored to individual needs. With a focus on expertise, clients can expect to rejuvenate their skin
              while indulging in a moment of self-care. Our advanced beauty services ensure a flawless experience
              that caters to both relaxation and effective skincare solutions.
            </p>
          </AnimBlock>
          <AnimBlock delay="d3">
            <div className="stats-row">
              {STATS.map((s) => (
                <div key={s.label} className="stat-item">
                  <span className="stat-num">{s.num}</span>
                  <span className="stat-label">{s.label}</span>
                </div>
              ))}
            </div>
          </AnimBlock>
          <AnimBlock delay="d4" style={{ marginTop: "2rem" }}>
            <Link className="btn-solid" href="/about">
              Our story
            </Link>
          </AnimBlock>
        </div>
        <div className="about-visual">
          <div className="about-card-main">
            <Image
              src="/images/Room.JPG"
              alt=""
              fill
              aria-hidden="true"
              className="about-card-bg"
              sizes="(max-width: 900px) 0px, 40vw"
            />
            <div className="about-inner-text">
              <span className="about-inner-eyebrow">Clinical precision</span>
              <span className="about-inner-big">Skin</span>
              <span
                style={{
                  color: "rgba(245,222,200,0.85)",
                  fontSize: "0.75rem",
                  fontWeight: 300,
                  textShadow: "0 2px 8px rgba(0,0,0,0.4)",
                }}
              >
                Science-backed. Results-driven.
              </span>
            </div>
          </div>
          <div className="about-card-float">
            <p className="float-label">Clients served</p>
            <p className="float-val">600+</p>
            <p className="float-sub">Across UK, US &amp; Nigeria</p>
          </div>
        </div>
      </div>
    </section>
  );
}
