import Image from "next/image";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { HOME_SERVICE_CARDS } from "@/data/services";

/** Four image cards teasing the treatment categories → /services. */
export function ServicesStrip() {
  return (
    <section className="services-strip">
      <div className="services-inner">
        <div className="services-header">
          <AnimBlock>
            <p className="section-eyebrow" style={{ color: "rgba(245,222,200,0.35)" }}>
              What we offer
            </p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h2 className="section-h2" style={{ color: "#F5DEC8" }}>
              Treatments for every skin story.
            </h2>
          </AnimBlock>
        </div>
        <div className="services-grid">
          {HOME_SERVICE_CARDS.map((card, i) => (
            <AnimBlock key={card.num} delay={`d${i + 1}` as "d1" | "d2" | "d3" | "d4"}>
              <Link href="/services" className="service-card" style={{ display: "block" }} aria-label={`${card.title} — view treatments`}>
                <Image
                  src={card.image}
                  alt=""
                  fill
                  aria-hidden="true"
                  className="service-card-bg"
                  sizes="(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 300px"
                />
                <div className="service-card-overlay" />
                <span className="service-card-badge">{card.badge}</span>
                <div className="service-card-content">
                  <h3 className="service-card-title">{card.title}</h3>
                  <p className="service-card-desc">{card.desc}</p>
                  <span className="service-card-btn">
                    <span className="svc-btn-ornament">✦</span>
                    More info
                    <span className="svc-btn-ornament">✦</span>
                  </span>
                </div>
              </Link>
            </AnimBlock>
          ))}
        </div>
        <div className="services-cta">
          <AnimBlock>
            <Link className="btn-solid" href="/services">
              View all treatments
            </Link>
          </AnimBlock>
        </div>
      </div>
    </section>
  );
}
