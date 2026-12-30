import Link from "next/link";
import { HeroVideo } from "./HeroVideo";

export function Hero() {
  return (
    <section className="hero-section">
      <HeroVideo />
      <div className="hero-video-overlay" />
      <div className="hero-bg-circle" style={{ width: 600, height: 600, right: -200, top: -100, zIndex: 2 }} />
      <div className="hero-bg-circle" style={{ width: 300, height: 300, left: -80, bottom: 80, zIndex: 2 }} />
      <div className="hero-inner">
        <p className="hero-eyebrow">Zeekarh Cosmetics · Aesthetic Clinic</p>
        <h1 className="hero-h1">
          Skin that tells your
          <br />
          <em>best story.</em>
        </h1>
        <p className="hero-sub">Your Skin Journey Is Unique, And Your Treatment Should Be Too</p>
        <div className="hero-btns">
          <Link className="btn-solid" href="/contact">
            Book a consultation
          </Link>
          <Link className="btn-outline" href="/services">
            View services
          </Link>
        </div>
      </div>
      <div className="scroll-indicator" aria-hidden="true">
        <span className="scroll-label">Scroll</span>
        <div className="scroll-line" />
      </div>
    </section>
  );
}
