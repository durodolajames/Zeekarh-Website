import type { Metadata } from "next";
import Link from "next/link";
import { createServiceRoleClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Booking status",
  robots: { index: false, follow: false },
};

const when = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Europe/London",
});
const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

type BookingRow = {
  reference: string;
  status: string;
  payment_status: string;
  scheduled_at: string;
  duration_minutes: number;
  total_pence: number;
  deposit_pence: number;
  balance_pence: number;
  services: { name: string } | null;
};

export default async function ConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const { ref } = await searchParams;

  let booking: BookingRow | null = null;
  if (ref) {
    const supabase = createServiceRoleClient();
    const { data } = await supabase
      .from("bookings")
      .select(
        `reference, status, payment_status, scheduled_at, duration_minutes,
         total_pence, deposit_pence, balance_pence, services ( name )`
      )
      .eq("reference", ref)
      .maybeSingle<BookingRow>();
    booking = data ?? null;
  }

  return (
    <section className="book-section">
      <div className="bk-card bk-confirm">
        {!ref && <p className="bk-lead">No booking reference in the link.</p>}
        {ref && !booking && (
          <>
            <p className="bk-eyebrow">Booking status</p>
            <h3 className="bk-confirm-title">We can&rsquo;t find that reference.</h3>
            <p className="bk-lead">
              Check the reference in your confirmation message — it looks like
              <strong> ZK-A1B2C3</strong>.
            </p>
          </>
        )}
        {booking && (
          <>
            <p className="bk-eyebrow">Booking status</p>
            <h3 className="bk-confirm-title">
              {booking.status === "pending_payment"
                ? "Slot held — deposit outstanding."
                : booking.payment_status === "refunded"
                  ? "Refunded."
                  : "You’re confirmed. See you soon."}
            </h3>
            <p className="bk-reference">
              Reference <strong>{booking.reference}</strong>
            </p>
            <dl className="bk-summary">
              <div>
                <dt>Treatment</dt>
                <dd>{booking.services?.name ?? "—"}</dd>
              </div>
              <div>
                <dt>When</dt>
                <dd>{when.format(new Date(booking.scheduled_at))} (Leeds time)</dd>
              </div>
              <div>
                <dt>Treatment price</dt>
                <dd>{money(booking.total_pence)}</dd>
              </div>
              <div>
                <dt>Balance due at appointment</dt>
                <dd>{money(booking.balance_pence)}</dd>
              </div>
            </dl>
            <p className="bk-hold-note">
              {booking.status === "pending_payment"
                ? `Your slot is on hold. If the deposit isn't paid within the hold window, the slot returns to the diary automatically.`
                : "Need to change something? Give us at least 24 hours' notice via WhatsApp or the contact page."}
            </p>
            <p className="bk-small">
              Move or cancel any time (up to 24 hours ahead) at{" "}
              <Link href="/book/manage">/book/manage</Link> with your reference and phone number.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
