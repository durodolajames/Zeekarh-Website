"use client";

import { useCallback, useState } from "react";
import "./../booking/booking.css";

type Booking = {
  reference: string;
  title: string;
  slug: string;
  when: string;
  status: string;
  paymentStatus: string;
  pricePence: number;
  depositPence: number;
  balancePence: number;
  canModify: boolean;
  cutoffHours: number;
};
type DayAvailability = { date: string; slots: string[] };

const slotTime = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London",
});
const chipDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London",
});
const longWhen = new Intl.DateTimeFormat("en-GB", {
  weekday: "long", day: "numeric", month: "long", hour: "numeric",
  minute: "2-digit", hour12: true, timeZone: "Europe/London",
});
const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

type Mode = "idle" | "view" | "reschedule" | "cancelled";

export function ManageBooking() {
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [mode, setMode] = useState<Mode>("idle");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");

  const reset = () => {
    setBooking(null);
    setMode("idle");
    setMessage("");
    setError("");
    setDays(null);
    setDate("");
    setSlot("");
  };

  const post = useCallback(async (path: string, body: unknown) => {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { res, json: await res.json() };
  }, []);

  const loadAvailability = useCallback(async (slug: string) => {
    setDays(null);
    try {
      const res = await fetch(`/api/availability?service=${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { days: DayAvailability[] };
      setDays(json.days);
    } catch {
      setError("Couldn't load times just now — please refresh.");
    }
  }, []);

  const find = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    const { res, json } = await post("/api/bookings/lookup", { reference, phone });
    setBusy(false);
    if (res.ok) {
      setBooking(json.booking);
      setMode("view");
    } else {
      setError(json.error ?? "Not found.");
    }
  };

  const move = async (newSlot: string) => {
    if (!booking) return;
    setError("");
    setBusy(true);
    const { res, json } = await post("/api/bookings/reschedule", {
      reference: booking.reference,
      phone,
      slot: newSlot,
    });
    setBusy(false);
    if (res.ok) {
      setMessage("Moved — your deposit carries over to the new time.");
      setMode("view");
      setSlot("");
      const { res: res2, json: json2 } = await post("/api/bookings/lookup", {
        reference: booking.reference,
        phone,
      });
      if (res2.ok) setBooking(json2.booking);
    } else {
      setError(json.error ?? "Couldn't move the booking.");
      if (json.code === "SLOT_TAKEN" || json.code === "SLOT_INVALID") setMode("reschedule");
    }
  };

  const cancel = async () => {
    if (!booking) return;
    setError("");
    setBusy(true);
    const { res, json } = await post("/api/bookings/cancel", {
      reference: booking.reference,
      phone,
    });
    setBusy(false);
    if (res.ok) {
      setMessage(json.message);
      setMode("cancelled");
    } else {
      setError(json.error ?? "Couldn't cancel the booking.");
    }
  };

  const startReschedule = () => {
    setError("");
    setMode("reschedule");
    setSlot("");
    if (booking) void loadAvailability(booking.slug);
  };

  return (
    <div className="bk-card">
      {mode === "idle" && (
        <div className="bk-step-body">
          <p className="bk-lead">
            Already booked? Enter your reference and the phone number you booked with to move or
            cancel (up to {""}
            <strong>24 hours</strong> before your appointment).
          </p>
          <div className="bk-form">
            <label className="bk-field">
              <span>Reference</span>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value.toUpperCase())}
                placeholder="ZK-A1B2C3"
                maxLength={9}
              />
            </label>
            <label className="bk-field">
              <span>Phone you booked with</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
                placeholder="07…"
                maxLength={20}
              />
            </label>
          </div>
          {error && <p className="bk-error">{error}</p>}
          <button type="button" className="bk-submit" onClick={find} disabled={busy || !reference || !phone}>
            {busy ? "Looking…" : "Find my booking"}
          </button>
        </div>
      )}

      {mode === "view" && booking && (
        <div className="bk-step-body">
          <p className="bk-eyebrow">Booking</p>
          <h3 className="bk-confirm-title">
            {booking.status === "pending_payment"
              ? "Held — deposit outstanding."
              : booking.status === "cancelled"
                ? "Cancelled."
                : "Confirmed."}
          </h3>
          <dl className="bk-summary">
            <div><dt>Treatment</dt><dd>{booking.title}</dd></div>
            <div><dt>When</dt><dd>{longWhen.format(new Date(booking.when))} (Leeds time)</dd></div>
            <div><dt>Reference</dt><dd>{booking.reference}</dd></div>
            <div><dt>Balance due</dt><dd>{money(booking.balancePence)}</dd></div>
          </dl>
          {message && <p className="bk-hold-note">{message}</p>}
          {error && <p className="bk-error">{error}</p>}
          {booking.canModify ? (
            <>
              <button type="button" className="bk-submit" onClick={startReschedule} disabled={busy}>
                Move to another time
              </button>
              <button type="button" className="bk-danger" onClick={cancel} disabled={busy}>
                Cancel booking
              </button>
            </>
          ) : (
            <p className="bk-small">
              This appointment is inside the {booking.cutoffHours}-hour change window — message us on
              WhatsApp or the contact page and we&rsquo;ll do our best.
            </p>
          )}
          <button type="button" className="bk-back" onClick={reset}>
            ← Look up another booking
          </button>
        </div>
      )}

      {mode === "reschedule" && booking && (
        <div className="bk-step-body">
          <button type="button" className="bk-back" onClick={() => setMode("view")}>
            ← Back
          </button>
          <p className="bk-lead">
            Moving <strong>{booking.title}</strong> — currently{" "}
            {longWhen.format(new Date(booking.when))}.
          </p>
          {!days && <p className="bk-loading">Checking the diary…</p>}
          {days && days.filter((d) => d.slots.length > 0).length === 0 && (
            <p className="bk-loading">No bookable times in the next two weeks — WhatsApp us.</p>
          )}
          {days && (
            <>
              <div className="bk-days" role="group" aria-label="Choose a day">
                {days.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    className={`bk-chip${date === d.date ? " active" : ""}`}
                    disabled={d.slots.length === 0}
                    onClick={() => {
                      setDate(d.date);
                      setSlot("");
                    }}
                  >
                    {chipDay.format(new Date(`${d.date}T12:00:00Z`))}
                  </button>
                ))}
              </div>
              {date && (
                <>
                  <p className="bk-label">Pick a new time</p>
                  <div className="bk-slots" role="group" aria-label="Choose a time">
                    {(days.find((d) => d.date === date)?.slots ?? []).map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`bk-slot${slot === s ? " active" : ""}`}
                        onClick={() => setSlot(s)}
                      >
                        {slotTime.format(new Date(s))}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {slot && (
                <button type="button" className="bk-submit" onClick={() => move(slot)} disabled={busy}>
                  {busy ? "Moving…" : "Move my booking"}
                </button>
              )}
            </>
          )}
          {error && <p className="bk-error">{error}</p>}
        </div>
      )}

      {mode === "cancelled" && (
        <div className="bk-step-body">
          <h3 className="bk-confirm-title">Cancelled.</h3>
          <p className="bk-lead">{message}</p>
          <p className="bk-small">
            Booked a deposit? Refunds are processed on our side — you&rsquo;ll hear from us within a
            few days.
          </p>
          <button type="button" className="bk-submit bk-home-btn" onClick={reset}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
