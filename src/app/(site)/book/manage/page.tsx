import type { Metadata } from "next";
import { ManageBooking } from "@/components/booking/ManageBooking";
import "@/components/booking/booking.css";

export const metadata: Metadata = {
  title: "Manage your booking",
  robots: { index: false, follow: false },
};

export default function ManagePage() {
  return (
    <>
      <section className="book-hero">
        <div className="book-hero-inner">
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
            Your booking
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
            Move it or cancel it.
          </h1>
          <p
            style={{
              fontSize: "0.85rem",
              fontWeight: 300,
              color: "rgba(245,222,200,0.45)",
              lineHeight: 1.9,
              marginBottom: 0,
            }}
          >
            Self-service changes up to 24 hours before your appointment.
          </p>
        </div>
      </section>
      <section className="book-section">
        <ManageBooking />
      </section>
    </>
  );
}
