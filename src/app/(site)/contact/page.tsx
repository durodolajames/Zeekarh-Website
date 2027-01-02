import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { SITE } from "@/data/site";
import { CONSULTATION } from "@/data/home";
import { SKIN_CONSULT_SLUG } from "@/data/services";
import { getPublicServices } from "@/lib/public-catalog";
import { FAQS } from "@/data/faqs";
import "@/components/contact/contact.css";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "WhatsApp, email or DM Zeekarh Cosmetics about treatments and consultations — replies within 24 hours. Studio in Pudsey, Leeds.",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contact | Zeekarh Cosmetics", url: "/contact" },
};

// The consultation fee chip reads the live services table so admin price
// edits show immediately (same pattern as /services).
export const revalidate = 0;

/**
 * Scotland pop-up. Renders nothing while null; when the pop-up is approved,
 * fill it in (see the BY Scalp Acuity blueprint: sealed date range + city +
 * deposit policy line).
 */
const POPUP: { city: string; dates: string; note: string } | null = null;

/** The four questions that actually block people from reaching out. */
const QUICK_ANSWERS = FAQS.slice(0, 4);

export default async function ContactPage() {
  const services = await getPublicServices();
  const consult = services.find((s) => s.slug === SKIN_CONSULT_SLUG);

  return (
    <div className="contact-page">
      <div className="contact-hero">
        <p className="contact-eyebrow">Get in touch</p>
        <h1 className="contact-title">Begin your skin journey.</h1>
        <p className="contact-lede">
          Ask us anything about your skin — or skip straight to booking.
        </p>
      </div>

      {POPUP && (
        <div className="popup-band">
          <p className="popup-city">{POPUP.city}</p>
          <p className="popup-dates">{POPUP.dates}</p>
          <p className="popup-note">{POPUP.note}</p>
        </div>
      )}

      <AnimBlock>
        <section className="contact-methods" aria-label="Contact methods">
          <a className="method-row" href={`mailto:${SITE.email}`}>
            <span className="method-label">Email</span>
            <span className="method-value">{SITE.email}</span>
            <span className="method-job">Bookings, orders and collaborations.</span>
          </a>
          <a
            className="method-row"
            href={SITE.social.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="method-label">WhatsApp</span>
            <span className="method-value">+44 7901 714126</span>
            <span className="method-job">
              Quick questions, fastest reply. Or call {SITE.phoneDisplay}.
            </span>
          </a>
          <a
            className="method-row"
            href={SITE.social.instagram.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="method-label">Instagram</span>
            <span className="method-value">@zeekarhcosmetics</span>
            <span className="method-job">DMs open — recent results and skin journeys.</span>
          </a>
          <p className="methods-note">We reply within 24 hours, Monday to Saturday.</p>
        </section>
      </AnimBlock>

      <AnimBlock delay="d1">
        <section className="place-grid">
          <div className="place-studio">
            <h2 className="contact-h2">The studio</h2>
            <p className="place-intro">
              Virtual consultations happen online. In-clinic treatments happen here:
            </p>
            <address className="studio-address">
              {SITE.address.line1}
              <br />
              {SITE.address.line2}
              <br />
              {SITE.address.line3}
            </address>
            <div className="studio-map">
              <iframe
                src={SITE.address.mapsEmbed}
                title="Map to Zeekarh Cosmetics — Unit 2 Viaduct Street, Pudsey"
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <a
              className="studio-link"
              href={SITE.address.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Get directions
            </a>
          </div>
          <div className="place-hours">
            <h2 className="contact-h2">Opening hours</h2>
            <ul className="hours-list">
              {SITE.hours.map((h) => (
                <li key={h.day} className="hours-row">
                  <span className="hours-day">{h.day}</span>
                  <span className="hours-time">{h.hours}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </AnimBlock>

      <AnimBlock delay="d1">
        <section className="consult-band">
          <div className="consult-photo">
            <Image
              src="/images/about_zeekarh.jpeg"
              alt="Zee - Lead Aesthetician"
              fill
              sizes="(max-width: 900px) 100vw, 380px"
            />
          </div>
          <div className="consult-body">
            <h2 className="contact-h2">Not sure where to start?</h2>
            <p className="contact-note-text">
              Start with a consultation — a deep dive into your skin, health and history
              that ends in a plan you can actually follow.
            </p>
            <ul className="contact-note-list">
              {CONSULTATION.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="contact-fee-grid">
              {consult && (
                <div className="contact-fee-chip">
                  <span className="contact-fee-country">
                    {/* Local SVG flags: the old emoji flags render as "GB"/"US" letters on Windows. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/flag-gb.svg"
                      alt=""
                      width={20}
                      height={10}
                      className="contact-fee-flag"
                    />
                    UK
                  </span>
                  <span className="contact-fee-value">{consult.price}</span>
                </div>
              )}
            </div>
            <p className="contact-note-highlight">
              £20 from your consultation fee is credited towards your first in-clinic
              treatment.
            </p>
            <Link className="booking-btn" href="/book">
              Book a consultation
            </Link>
          </div>
        </section>
      </AnimBlock>

      <AnimBlock delay="d1">
        <section className="contact-qa" aria-label="Quick answers">
          <h2 className="contact-h2">Quick answers</h2>
          <div className="qa-list">
            {QUICK_ANSWERS.map((f) => (
              <div key={f.q} className="qa-item">
                <p className="qa-q">{f.q}</p>
                <p className="qa-a">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </AnimBlock>
    </div>
  );
}
