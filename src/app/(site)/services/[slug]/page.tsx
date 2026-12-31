import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { createClient } from "@/lib/supabase/server";
import { SITE } from "@/data/site";
import { SERVICES, serviceImage } from "@/data/services";
import "@/components/services/services.css";

// ISR: admin edits (description, FAQs) appear on the public page within
// five minutes; unknown slugs are still 404s, never per-request lookups.
export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = SERVICES.find((s) => s.slug === slug);
  if (!service) return {};
  return {
    title: `${service.title} — ${service.price}`,
    description: service.description,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: {
      title: `${service.title} | Zeekarh Cosmetics`,
      description: service.description,
      url: `/services/${service.slug}`,
    },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = SERVICES.find((s) => s.slug === slug);
  if (!service) notFound();

  // Admin-editable bits live in the database: description override + FAQs.
  // Any failure (table missing, DB down) falls back to the static copy.
  let dbDescription: string | null = null;
  let faqs: { id: string; question: string; answer: string }[] = [];
  try {
    const supabase = await createClient();
    const { data: row } = await supabase
      .from("services")
      .select("id, description")
      .eq("slug", slug)
      .maybeSingle<{ id: string; description: string | null }>();
    if (row) {
      if (row.description) dbDescription = row.description;
      const { data: faqRows } = await supabase
        .from("service_faqs")
        .select("id, question, answer")
        .eq("service_id", row.id)
        .order("sort_order");
      faqs = (faqRows as typeof faqs) ?? [];
    }
  } catch {
    // fall back to the static copy
  }

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.title,
          description: service.description,
          provider: {
            "@type": "BeautySalon",
            name: SITE.name,
            address: `${SITE.address.line1}, ${SITE.address.postalCode}, ${SITE.address.locality}`,
            telephone: SITE.phoneDisplay,
          },
          areaServed: "Leeds, UK",
          offers: {
            "@type": "Offer",
            price: Number.parseInt(service.price.replace(/[^\d]/g, ""), 10),
            priceCurrency: "GBP",
          },
        }}
      />

      <section className="svc-detail">
        <div className="svc-detail-inner">
          <Link href="/services" className="svc-back">
            ← All services
          </Link>

          <div className="svc-detail-grid">
            <div className="svc-detail-photo">
              <Image
                src={serviceImage(service)}
                alt={service.title}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="svc-detail-img"
              />
            </div>

            <div className="svc-detail-info">
              <span className="svc-cat">{service.category}</span>
              <h1 className="svc-detail-title">{service.title}</h1>
              <p className="svc-detail-price-row">
                <span className="svc-detail-price">{service.price}</span>
                <span className="svc-detail-duration">⏱ {service.duration}</span>
              </p>
              <p className="svc-detail-desc">{dbDescription ?? service.description}</p>
              {faqs.length > 0 && (
                <div className="svc-detail-faqs">
                  <h2 className="svc-detail-faqs-h">Common questions</h2>
                  {faqs.map((f) => (
                    <div key={f.id} className="svc-detail-faq">
                      <p className="svc-detail-faq-q">{f.question}</p>
                      <p className="svc-detail-faq-a">{f.answer}</p>
                    </div>
                  ))}
                </div>
              )}
              {service.tag && <span className="svc-tag">{service.tag}</span>}

              <div className="svc-detail-cta">
                <Link
                  href={`/book?service=${service.slug}`}
                  className="svc-detail-book"
                >
                  <span className="services-cta-btn-mark">✦</span>
                  Book this treatment
                  <span className="services-cta-btn-mark">✦</span>
                </Link>
                <a
                  href={`https://wa.me/${SITE.social.whatsappFooter.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
                    `Hi, I'd like to ask about ${service.title}.`
                  )}`}
                  className="svc-detail-wa"
                  target="_blank"
                  rel="noreferrer"
                >
                  Questions? Ask on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="svcs-cta-section">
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
        <Link className="services-cta-btn" href="/contact">
          <span className="services-cta-btn-mark">✦</span>
          Book a consultation
          <span className="services-cta-btn-mark">✦</span>
        </Link>
      </section>
    </>
  );
}
