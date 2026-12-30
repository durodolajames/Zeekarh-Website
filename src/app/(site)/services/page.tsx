import type { Metadata } from "next";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { ServicesExplorer } from "@/components/services/ServicesExplorer";
import { SERVICES } from "@/data/services";
import "@/components/services/services.css";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore facials, peels, microneedling, and personalized consultations tailored to your skin.",
  alternates: { canonical: "/services" },
  openGraph: { title: "Services | Zeekarh Cosmetics", url: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <ServicesExplorer services={SERVICES} />

      <section className="svcs-cta-section">
        <AnimBlock>
          <p
            style={{
              fontSize: "0.62rem",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(245,222,200,0.3)",
              fontWeight: 300,
              marginBottom: "1.2rem",
            }}
          >
            Not sure where to start?
          </p>
        </AnimBlock>
        <AnimBlock delay="d1">
          <h2
            style={{
              fontFamily: "var(--font-playfair, 'Playfair Display'), serif",
              fontStyle: "italic",
              fontSize: "clamp(1.8rem,3.5vw,2.8rem)",
              color: "#F5DEC8",
              marginBottom: "1rem",
              fontWeight: 400,
            }}
          >
            Let us guide you.
          </h2>
        </AnimBlock>
        <AnimBlock delay="d2">
          <p
            style={{
              fontSize: "0.85rem",
              fontWeight: 300,
              color: "rgba(245,222,200,0.45)",
              lineHeight: 1.9,
              marginBottom: "2rem",
              maxWidth: 460,
              margin: "0 auto 2rem",
            }}
          >
            Start with a consultation and we&rsquo;ll build a treatment plan designed around your skin&rsquo;s specific needs
            and goals.
          </p>
        </AnimBlock>
        <AnimBlock delay="d3">
          <Link className="services-cta-btn" href="/contact">
            <span className="services-cta-btn-mark">✦</span>
            Book a consultation
            <span className="services-cta-btn-mark">✦</span>
          </Link>
        </AnimBlock>
      </section>
    </>
  );
}
