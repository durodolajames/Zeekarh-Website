import type { Metadata } from "next";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { ServicesExplorer } from "@/components/services/ServicesExplorer";
import { getPublicServices } from "@/lib/public-catalog";
import "@/components/services/services.css";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore facials, peels, microneedling, and personalized consultations tailored to your skin.",
  alternates: { canonical: "/services" },
  openGraph: { title: "Services | Zeekarh Cosmetics", url: "/services" },
};

// The menu is read from the services table on every request so admin edits
// (prices, names, durations) show immediately.
export const revalidate = 0;

export default async function ServicesPage() {
  const services = await getPublicServices();
  return (
    <>
      <ServicesExplorer services={services} />

      <section className="svcs-cta-section">
        <AnimBlock>
          <p
            style={{
              fontSize: "0.75rem",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "rgba(245,222,200,0.6)",
              fontWeight: 500,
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
              fontSize: "0.875rem",
              fontWeight: 300,
              color: "rgba(245,222,200,0.6)",
              lineHeight: 1.9,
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
