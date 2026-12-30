import type { Metadata } from "next";
import Image from "next/image";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { SITE } from "@/data/site";
import { CONSULTATION } from "@/data/home";
import "@/components/contact/contact.css";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Book your consultation and start your skincare journey with Zeekarh Cosmetics.",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contact | Zeekarh Cosmetics", url: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="contact-page">
      <div className="contact-hero" style={{ animation: "fadeUp 0.7s ease both" }}>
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
          Get in touch
        </p>
        <h1
          style={{
            fontFamily: "var(--font-playfair, 'Playfair Display'), serif",
            fontSize: "clamp(2rem,5vw,3.8rem)",
            fontStyle: "italic",
            fontWeight: 400,
            color: "#F5DEC8",
            lineHeight: 1.15,
            marginBottom: "1rem",
          }}
        >
          Begin your skin journey.
        </h1>
        <p
          style={{
            fontSize: "0.85rem",
            fontWeight: 300,
            color: "rgba(245,222,200,0.4)",
            lineHeight: 1.9,
            maxWidth: 460,
            margin: "0 auto",
          }}
        >
          Book a consultation or reach out with any questions — we&rsquo;re here to help you find the right path to your
          skin goals.
        </p>
      </div>

      <div className="contact-grid">
        <AnimBlock>
          <div className="contact-info">
            <div className="contact-note-card">
              <h2 className="contact-note-title">Please Read Before Booking</h2>
              <p className="contact-note-text">
                This is a virtual skincare consultation, so kindly ensure you&rsquo;re in a quiet space with good lighting
                for the best experience.
              </p>

              <p className="contact-note-text" style={{ marginTop: "0.8rem" }}>The consultation includes:</p>
              <ul className="contact-note-list">
                <li>A comprehensive skin analysis</li>
                <li>An 8-month personalized skincare routine/guide</li>
                <li>Product recommendations tailored to your skin type, concerns, and budget</li>
                <li>Guidance on where to purchase the right products</li>
              </ul>

              <p className="contact-note-text" style={{ marginTop: "0.8rem" }}>Consultation Fee:</p>
              <div className="contact-fee-grid">
                {CONSULTATION.pricing.map((p) => (
                  <div key={p.label} className="contact-fee-chip">
                    <span className="contact-fee-country">
                      {/* Local SVG flags: the old emoji flags render as "GB"/"US" letters on Windows. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/images/flag-${p.code}.svg`}
                        alt=""
                        width={20}
                        height={10}
                        style={{ borderRadius: 2, verticalAlign: "-1px", marginRight: 6 }}
                      />
                      {p.label}
                    </span>
                    <span className="contact-fee-value">{p.val}</span>
                  </div>
                ))}
              </div>

              <p className="contact-note-highlight">
                ✨ If you decide to book an in-clinic treatment afterwards, £20 from your consultation fee will be
                credited towards your treatment.
              </p>
              <p className="contact-note-text" style={{ marginTop: "0.9rem" }}>
                To get the most out of your session, please have a list or clear photos of all the skincare products
                you&rsquo;re currently using.
              </p>
            </div>
          </div>
        </AnimBlock>

        <AnimBlock delay="d2">
          <div className="booking-card">
            <div className="booking-image-wrap">
              <Image src="/images/about_zeekarh.jpeg" alt="Zee - Lead Aesthetician" fill sizes="(max-width: 900px) 300px, 30vw" />
            </div>
            {/* Fresha until the in-house /book wizard replaces it in Phase 2. */}
            <a className="booking-btn" href={SITE.freshaUrl} target="_blank" rel="noopener noreferrer">
              Book now
            </a>
          </div>
        </AnimBlock>
      </div>
    </div>
  );
}
