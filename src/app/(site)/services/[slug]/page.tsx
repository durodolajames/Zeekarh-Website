import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ServiceFaq, type FaqItem } from "@/components/services/ServiceFaq";
import { createClient } from "@/lib/supabase/server";
import { getPublicServices } from "@/lib/public-catalog";
import { SITE } from "@/data/site";
import { serviceImage, type Service } from "@/data/services";
import { SERVICE_DETAILS } from "@/data/service-details";
import "@/components/services/services.css";

// Live like /services: the catalogue (name, price, duration) comes from the
// services table every request, so admin edits show immediately. FAQs live in
// the DB too; the unique page blocks (treats, facts, steps, related) come from
// the per-slug content file, DB FAQs taking precedence over the fallbacks.
export const revalidate = 0;

function ClockIcon() {
  return (
    <svg viewBox="0 0 12 12" fill="none" strokeWidth="1.4" aria-hidden="true">
      <circle cx="6" cy="6" r="4.6" />
      <path d="M6 3.4v2.6l1.7 1" />
    </svg>
  );
}

function LeafMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.2" aria-hidden="true">
      <path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14Z" />
      <path d="M5 19 13 11" />
    </svg>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const services = await getPublicServices();
  const service = services.find((s) => s.slug === slug);
  if (!service) return {};
  const detail = SERVICE_DETAILS[slug];
  // The root layout's title template appends "| Zeekarh Cosmetics" itself.
  const title = detail ? detail.seoTitle : `${service.title} — ${service.price}`;
  const description = detail?.meta ?? service.description;
  return {
    title,
    description,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: { title, description, url: `/services/${service.slug}` },
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const services = await getPublicServices();
  const service = services.find((s) => s.slug === slug);
  if (!service) notFound();

  const detail = SERVICE_DETAILS[slug];

  // Admin-editable FAQs live in the database; the per-slug fallbacks keep the
  // section (and its schema) present on pages the owner hasn't filled yet.
  let dbFaqs: { id: string; question: string; answer: string }[] = [];
  try {
    const supabase = await createClient();
    const { data: row } = await supabase
      .from("services")
      .select("id")
      .eq("slug", slug)
      .maybeSingle<{ id: string }>();
    if (row) {
      const { data: faqRows } = await supabase
        .from("service_faqs")
        .select("id, question, answer")
        .eq("service_id", row.id)
        .order("sort_order");
      dbFaqs = (faqRows as typeof dbFaqs) ?? [];
    }
  } catch {
    // FAQs fall back to the static ones rather than breaking the page
  }
  const faqs: FaqItem[] =
    dbFaqs.length > 0
      ? dbFaqs
      : (detail?.faqs ?? []).map((f, i) => ({ id: `fallback-${i}`, ...f }));

  const related = (detail?.related ?? [])
    .map((r) => services.find((s) => s.slug === r))
    .filter((s): s is Service => Boolean(s))
    .slice(0, 3);

  const facts = detail?.facts;
  const factCards = facts
    ? (
        [
          { label: "Downtime", value: facts.downtime },
          { label: "Course", value: facts.course },
          { label: "Spacing", value: facts.spacing },
          { label: "Before you book", value: facts.prep },
        ] as const
      ).filter((f) => Boolean(f.value))
    : [];

  const bookHref =
    detail?.consultFirst
      ? "/book?service=new-client-consultation-treatment"
      : `/book?service=${service.slug}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.title,
          description: service.description,
          serviceType: service.category,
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
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
            { "@type": "ListItem", position: 2, name: "Treatments", item: `${SITE.url}/services` },
            { "@type": "ListItem", position: 3, name: service.title },
          ],
        }}
      />
      {faqs.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }}
        />
      )}

      {/* Hero — breadcrumbs, photo, the essentials */}
      <section className="svcsd-hero">
        <span className="svcsd-hero-ring" />
        <nav className="svcsd-crumbs" aria-label="Breadcrumb">
          <ol>
            <li><Link href="/">Home</Link> <span className="sep">/</span></li>
            <li><Link href="/services">Treatments</Link> <span className="sep">/</span></li>
            <li><span aria-current="page">{service.title}</span></li>
          </ol>
        </nav>
        <div className="svcsd-hero-inner">
          <div className="svcsd-photo">
            <Image
              src={serviceImage(service)}
              alt={`${service.title} at Zeekarh Cosmetics in Pudsey, Leeds`}
              fill
              priority
              sizes="(max-width: 860px) 100vw, 430px"
              style={{ objectFit: "cover", objectPosition: "50% 30%" }}
            />
          </div>
          <div className="svcsd-info">
            <p className="svcsd-eyebrow">{service.category}</p>
            <h1 className="svcsd-title">{service.title}</h1>
            <p className="svcsd-meta">
              <span className="svcsd-price">{service.price}</span>
              <span className="svcsd-dur"><ClockIcon /> {service.duration} per session</span>
            </p>
            <p className="svcsd-lead">{service.description}</p>
            {(detail?.treats ?? []).length > 0 && (
              <div className="svcs-chiprow">
                {detail!.treats.map((t) => (
                  <span key={t} className="svcs-chip-dark">{t}</span>
                ))}
              </div>
            )}
            <div className="svcsd-cta">
              <Link href={bookHref} className="svcsd-book">
                {detail?.consultFirst ? "Book a consultation first" : "Book this treatment"}
              </Link>
              <a
                href={`https://wa.me/${SITE.social.whatsappFooter.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
                  `Hi, I'd like to ask about ${service.title}.`
                )}`}
                className="svcsd-wa"
                target="_blank"
                rel="noreferrer"
              >
                Questions? Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Good to know — the decision facts */}
      {factCards.length > 0 && (
        <dl className="svcsd-facts" id="facts">
          <div className="svcsd-facts-inner">
            {factCards.map((f) => (
              <div key={f.label} className="svcsd-fact">
                <dt><ClockIcon /> {f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </div>
        </dl>
      )}

      {/* On this page */}
      <nav className="svcsd-toc" aria-label="On this page">
        {factCards.length > 0 && <a href="#facts">The facts</a>}
        <a href="#about">About</a>
        {faqs.length > 0 && <a href="#faq">Questions</a>}
        {related.length > 0 && <a href="#related">Related</a>}
      </nav>

      {/* About + how the session goes */}
      <section className="svcsd-section" id="about">
        <div className="svcsd-cols">
          <div>
            <h2>Who it&rsquo;s for</h2>
            {(detail?.who ?? [service.description]).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div>
            <h2>How the session goes</h2>
            {(detail?.steps ?? []).length > 0 ? (
              <ol className="svcsd-steps">
                {detail!.steps!.map((st) => (
                  <li key={st.title}>
                    <div>
                      <h3>{st.title}</h3>
                      <p>{st.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="svcsd-steps-empty">
                Every session is built around your skin — the assessment shapes
                the treatment on the day.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* FAQs */}
      {faqs.length > 0 && (
        <section className="svcsd-section" id="faq">
          <h2>Common questions</h2>
          <ServiceFaq items={faqs} />
        </section>
      )}

      {/* Related treatments — the internal cluster */}
      {related.length > 0 && (
        <section className="svcsd-related" id="related">
          <div className="svcsd-related-inner">
            <h2>Often paired with</h2>
            <div className="svcsd-rel-grid">
              {related.map((r) => (
                <Link key={r.slug} href={`/services/${r.slug}`} className="svcsd-rel-card">
                  <h3>{r.title}</h3>
                  <p>{SERVICE_DETAILS[r.slug]?.treats.slice(0, 3).join(" · ")}</p>
                  <span className="svcsd-rel-meta">
                    <span className="svcsd-rel-price">{r.price}</span>
                    <span className="svcsd-rel-go">View treatment</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Closing */}
      <section className="svcsd-closing">
        <p className="svcsd-closing-eyebrow">Not sure where to start?</p>
        <h2>Let us guide you.</h2>
        <p>Book a consultation and we&rsquo;ll build a treatment plan around your skin&rsquo;s specific needs and goals.</p>
        <Link className="svcsd-closing-cta" href="/book?service=new-client-consultation-treatment">
          Book a consultation
        </Link>
        <a
          className="svcsd-closing-wa"
          href={`https://wa.me/${SITE.social.whatsappFooter.replace(/[^\d]/g, "")}?text=${encodeURIComponent(
            `Hi, I'd like to ask about ${service.title}.`
          )}`}
          target="_blank"
          rel="noreferrer"
        >
          Questions? Ask on WhatsApp
        </a>
      </section>
    </>
  );
}
