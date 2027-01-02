import type { Metadata } from "next";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { getPublicServices } from "@/lib/public-catalog";
import "@/components/booking/booking.css";

export const metadata: Metadata = {
  title: "Book a treatment",
  description:
    "Choose a treatment, pick a time from the live diary, and hold your slot at Zeekarh Cosmetics in Leeds.",
  alternates: { canonical: "/book" },
  // The booking funnel is not a landing page; keep it out of search.
  robots: { index: false, follow: false },
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  // The wizard renders the prices the owner edits in the admin — read the
  // live catalogue on every request, same as the /services menu.
  const services = await getPublicServices();
  return (
    <>
      <section className="book-hero">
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
        <div
          className="hero-bg-circle"
          style={{
            width: 260,
            height: 260,
            right: 40,
            top: -180,
            position: "absolute",
            borderRadius: "50%",
            border: "1px solid rgba(245,222,200,0.08)",
            pointerEvents: "none",
          }}
        />
        <div className="book-hero-inner">
          <p
            style={{
              fontSize: "0.75rem",
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(245,222,200,0.68)",
              fontWeight: 300,
              marginBottom: "1.2rem",
            }}
          >
            Book your visit
          </p>
          <h1
            style={{
              fontFamily: "var(--font-playfair, 'Playfair Display'), serif",
              fontSize: "clamp(2.2rem,5vw,3.6rem)",
              fontStyle: "italic",
              fontWeight: 400,
              color: "#F5DEC8",
              lineHeight: 1.15,
              marginBottom: "1rem",
            }}
          >
            Reserve your slot.
          </h1>
          <p
            style={{
              fontSize: "0.9rem",
              fontWeight: 300,
              color: "rgba(245,222,200,0.72)",
              lineHeight: 1.8,
              marginBottom: 0,
            }}
          >
            Live availability straight from the clinic diary — pick a treatment, choose a time, and
            hold your spot.
          </p>
        </div>
      </section>

      <section className="book-section">
        <BookingWizard services={services} presetService={service} />
      </section>
    </>
  );
}
