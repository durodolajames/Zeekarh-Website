"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { SERVICE_FILTERS, serviceImage, type Service, type ServiceCategory } from "@/data/services";
import "@/components/services/services.css";

type Filter = (typeof SERVICE_FILTERS)[number];

/**
 * Hero with category pills + photo-card grid. One client component because the
 * pill state drives which cards show; everything is server-rendered first so
 * all treatments are in the HTML for crawlers.
 */
export function ServicesExplorer({ services }: { services: Service[] }) {
  const [activeFilter, setActiveFilter] = useState<Filter>("All");
  const visible = activeFilter === "All" ? services : services.filter((s) => s.category === activeFilter);

  return (
    <>
      <section className="svcs-hero">
        <div
          className="hero-bg-circle"
          style={{
            width: 400,
            height: 400,
            right: -100,
            top: -100,
            position: "absolute",
            borderRadius: "50%",
            border: "1px solid rgba(61,122,69,0.1)",
            pointerEvents: "none",
          }}
        />
        <div className="svcs-hero-inner">
          <p
            style={{
              fontSize: "0.62rem",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(245,222,200,0.35)",
              fontWeight: 300,
              marginBottom: "1.2rem",
            }}
          >
            What we offer
          </p>
          <h1
            style={{
              fontFamily: "var(--font-playfair, 'Playfair Display'), serif",
              fontSize: "clamp(2.2rem,5vw,4rem)",
              fontStyle: "italic",
              fontWeight: 400,
              color: "#F5DEC8",
              lineHeight: 1.15,
              marginBottom: "1rem",
            }}
          >
            Treatments for every skin story.
          </h1>
          <p
            style={{
              fontSize: "0.85rem",
              fontWeight: 300,
              color: "rgba(245,222,200,0.45)",
              lineHeight: 1.9,
              marginBottom: "2.5rem",
            }}
          >
            Every treatment is customised to your unique skin profile, concerns, and goals.
          </p>
          <div className="filter-row" role="group" aria-label="Filter treatments by category">
            {SERVICE_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`filter-btn${activeFilter === f ? " active" : ""}`}
                aria-pressed={activeFilter === f}
                onClick={() => setActiveFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="svcs-grid-section">
        <p className="svcs-count">Showing {visible.length} {visible.length === 1 ? "treatment" : "treatments"}</p>
        <div className="svcs-grid">
          {visible.map((s, i) => (
            <AnimBlock key={s.slug} delay={`d${(i % 3) + 1}` as "d1" | "d2" | "d3"}>
              <Link href={`/services/${s.slug}`} className="svc-card svc-photo-card" aria-label={`${s.title} — details and booking`}>
                <span className="svc-photo">
                  <Image
                    src={serviceImage(s)}
                    alt={s.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="svc-photo-img"
                  />
                  <span className="svc-duration-badge">⏱ {s.duration}</span>
                </span>
                <span className="svc-body">
                  {s.tag && <span className="svc-tag">{s.tag}</span>}
                  <span className="svc-cat">{s.category as ServiceCategory}</span>
                  <h3 className="svc-title">{s.title}</h3>
                  <span className="svc-meta">
                    <span className="svc-price">{s.price}</span>
                    <span className="svc-details-link">Details →</span>
                  </span>
                </span>
              </Link>
            </AnimBlock>
          ))}
        </div>
      </section>
    </>
  );
}
