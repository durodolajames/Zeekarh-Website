import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "@/components/about/about.css";
import { AnimBlock } from "@/components/motion/AnimBlock";

export const metadata: Metadata = {
  title: "About",
  description:
    "Meet Zeekarh Cosmetics founder Ngozi and learn the philosophy behind our skincare approach.",
  alternates: { canonical: "/about" },
  openGraph: { title: "About | Zeekarh Cosmetics", url: "/about" },
};

const CREDENTIALS = [
  { label: "Role", val: "Founder & Lead Aesthetician" },
  { label: "Specialisation", val: "Acne, Rosacea & Pigmentation" },
  { label: "Experience", val: "6+ Years in Clinical Skincare" },
  { label: "Based in", val: "Leeds, United Kingdom" },
];

export default function AboutPage() {
  return (
    <>
      <section className="about-hero" style={{ paddingTop: "5rem" }}>
        <div className="about-hero-photo">
          {/* Intrinsic 960×1280 on purpose (not `fill`): the original in-flow
              <img> let the photo's 3:4 proportions set the row height, which is
              the live look on both desktop and mobile. */}
          <Image
            src="/images/about_zeekarh.jpeg"
            alt="Ngozi - Founder and Lead Aesthetician at Zeekarh Cosmetics"
            width={960}
            height={1280}
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        </div>
        <div className="about-hero-content">
          <p
            style={{
              fontSize: "0.6rem",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(245,222,200,0.35)",
              fontWeight: 300,
              marginBottom: "1.2rem",
            }}
          >
            Meet your aesthetician
          </p>
          <h1
            style={{
              fontFamily: "var(--font-playfair, 'Playfair Display'), serif",
              fontStyle: "italic",
              fontSize: "clamp(2.2rem,4vw,3.5rem)",
              fontWeight: 400,
              color: "#F5DEC8",
              lineHeight: 1.15,
              marginBottom: "0.5rem",
            }}
          >
            Hi there! I&rsquo;m Ngozi (your skin&rsquo;s best friend).
          </h1>
          <p
            style={{
              fontSize: "0.68rem",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#3D7A45",
              fontWeight: 300,
              marginBottom: "1.8rem",
            }}
          >
            Founder &amp; Lead Aesthetician
          </p>
          <div style={{ width: 32, height: 1, background: "rgba(245,222,200,0.15)", marginBottom: "1.8rem" }} />
          <p
            style={{
              fontSize: "0.88rem",
              fontWeight: 300,
              lineHeight: 1.95,
              color: "rgba(245,222,200,0.55)",
              maxWidth: 420,
              marginBottom: "1rem",
            }}
          >
            I&rsquo;m an Aesthetician based in Leeds, UK. I don&rsquo;t just treat skin, I help you understand it. I specialise
            in the management of inflammatory conditions like acne, rosacea, and pigmentation.
          </p>
          <p
            style={{
              fontSize: "0.88rem",
              fontWeight: 300,
              lineHeight: 1.95,
              color: "rgba(245,222,200,0.55)",
              maxWidth: 420,
            }}
          >
            Whether we&rsquo;re meeting for an in-person treatment or an online consultation, my goal is to cut through the
            noise of the retail market and build a tailored skincare routine and treatment plan that actually work
            for your unique concerns.
          </p>
        </div>
      </section>

      <div className="about-creds">
        <div className="creds-inner">
          {CREDENTIALS.map((c) => (
            <AnimBlock key={c.label}>
              <div className="cred-item">
                <p className="cred-label">{c.label}</p>
                <p className="cred-val">{c.val}</p>
              </div>
            </AnimBlock>
          ))}
        </div>
      </div>

      <section className="philosophy-section">
        <div className="phil-orb a" aria-hidden="true" />
        <div className="phil-orb b" aria-hidden="true" />
        <div className="phil-inner">
          <div className="phil-panel">
            <AnimBlock>
              <p className="phil-kicker">The philosophy</p>
            </AnimBlock>
            <AnimBlock delay="d1">
              <h2 className="phil-title">Skincare rooted in science, delivered with care.</h2>
            </AnimBlock>
            <AnimBlock delay="d2">
              <p className="phil-body">
                At Zeekarh Cosmetics, every treatment is approached with clinical precision and a deep respect for
                the skin&rsquo;s natural intelligence. The goal is never to mask - it&rsquo;s to understand, restore, and elevate.
                Each client receives a bespoke experience built around their unique skin profile, lifestyle, and
                goals.
              </p>
            </AnimBlock>
            <AnimBlock delay="d3" className="phil-cta-row">
              <Link className="phil-btn" href="/contact">
                <span className="phil-btn-mark">✦</span>
                Book a consultation
                <span className="phil-btn-mark">✦</span>
              </Link>
            </AnimBlock>
          </div>
        </div>
      </section>
    </>
  );
}
