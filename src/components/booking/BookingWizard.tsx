"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SERVICES } from "@/data/services";
import "./booking.css";

type DayAvailability = { date: string; slots: string[] };
type Confirmation = {
  reference: string;
  title: string;
  when: string;
  pricePence: number;
  depositPence: number;
  holdMinutes: number;
  checkoutUrl: string | null;
};

const slotTime = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Europe/London",
});
const chipDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/London",
});
const longWhen = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Europe/London",
});

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;
/** Cosmetic estimate for the button label; the API returns the exact deposit. */
const depositEstimate = (slug: string) => {
  const s = SERVICES.find((x) => x.slug === slug);
  const m = s ? /\d+/.exec(s.price) : null;
  return m ? money((Number(m[0]) * 100) / 2) : "";
};
const CATEGORIES = [...new Set(SERVICES.map((s) => s.category))];

/**
 * Three-step booking wizard: treatment → date & time → details.
 * Slots come from the database availability engine via /api/availability;
 * the created booking is a pending_payment hold that self-expires.
 */
export function BookingWizard({ presetService }: { presetService?: string }) {
  const [step, setStep] = useState<1 | 2 | 3>(presetService && SERVICES.some((s) => s.slug === presetService) ? 2 : 1);
  const [serviceSlug, setServiceSlug] = useState(
    presetService && SERVICES.some((s) => s.slug === presetService) ? presetService : ""
  );
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const service = SERVICES.find((s) => s.slug === serviceSlug);

  const loadAvailability = useCallback(async (slug: string) => {
    setDays(null);
    setLoadError("");
    try {
      const res = await fetch(`/api/availability?service=${encodeURIComponent(slug)}`);
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { days: DayAvailability[] };
      setDays(json.days);
    } catch {
      setLoadError("Couldn't load times just now — please refresh and try again.");
    }
  }, []);

  // Deep link: /book?service=<slug> arrives preselected with its diary loaded.
  useEffect(() => {
    if (!presetService || !SERVICES.some((s) => s.slug === presetService)) return;
    void (async () => {
      await loadAvailability(presetService);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The slot is re-verified when the user clicks Continue (see below), not in
  // an effect — slots only need refreshing on demand, never on render.

  const pickService = (slug: string) => {
    setServiceSlug(slug);
    setDate("");
    setSlot("");
    setLoadError("");
    setStep(2);
    void loadAvailability(slug);
  };

  const openSlots = days?.filter((d) => d.slots.length > 0) ?? [];
  const chosenDay = days?.find((d) => d.date === date);
  const slotGone = step === 3 && !!slot && !(chosenDay?.slots ?? []).includes(slot);

  const submit = async () => {
    setFormError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: serviceSlug,
          slot,
          name,
          phone,
          email,
          notes,
          agreePolicy: agree,
        }),
      });
      const json = await res.json();
      if (res.status === 201) {
        setConfirmation(json as Confirmation);
      } else {
        setFormError(json.error ?? "Something went wrong. Please try again.");
        if (json.code === "SLOT_TAKEN" || json.code === "SLOT_INVALID") setStep(2);
      }
    } catch {
      setFormError("Network problem — please try again.");
    }
    setSubmitting(false);
  };

  if (confirmation) {
    return (
      <div className="bk-card bk-confirm" role="status">
        <p className="bk-eyebrow">Booking held</p>
        <h3 className="bk-confirm-title">You&rsquo;re in the diary.</h3>
        <p className="bk-reference">
          Reference <strong>{confirmation.reference}</strong>
        </p>
        <dl className="bk-summary">
          <div>
            <dt>Treatment</dt>
            <dd>{confirmation.title}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>{longWhen.format(new Date(confirmation.when))} (Leeds time)</dd>
          </div>
          <div>
            <dt>Treatment price</dt>
            <dd>{money(confirmation.pricePence)}</dd>
          </div>
          <div>
            <dt>Deposit to confirm</dt>
            <dd>{money(confirmation.depositPence)}</dd>
          </div>
        </dl>
        {confirmation.checkoutUrl ? (
          <a className="bk-submit bk-pay-btn" href={confirmation.checkoutUrl}>
            Pay {money(confirmation.depositPence)} deposit now
          </a>
        ) : null}
        <p className="bk-hold-note">
          {confirmation.checkoutUrl
            ? `Your slot is held for ${confirmation.holdMinutes} minutes. Paying the deposit confirms the booking — you'll come straight back to your status page afterwards.`
            : `Your slot is held for ${confirmation.holdMinutes} minutes. Deposit payment by card is the very next feature on this page — we'll email ${email || "you"} your details either way.`}
        </p>
        <p className="bk-small">
          Need to move or cancel later? <Link href="/book/manage">Manage your booking</Link> with
          your reference and phone number.
        </p>
        <Link href="/" className="bk-submit bk-home-btn">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="bk-card">
      <ol className="bk-steps" aria-label="Booking progress">
        {["Treatment", "Date & time", "Your details"].map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          return (
            <li
              key={label}
              className={`bk-step${step === n ? " active" : ""}${step > n ? " done" : ""}`}
              aria-current={step === n ? "step" : undefined}
            >
              <span className="bk-step-num">{n}</span> {label}
            </li>
          );
        })}
      </ol>

      {step === 1 && (
        <div className="bk-step-body">
          <p className="bk-lead">Choose your treatment.</p>
          {CATEGORIES.map((cat) => (
            <div key={cat} className="bk-cat">
              <p className="bk-cat-name">{cat}</p>
              <ul className="bk-svc-list">
                {SERVICES.filter((s) => s.category === cat).map((s) => (
                  <li key={s.slug}>
                    <button type="button" className="bk-svc" onClick={() => pickService(s.slug)}>
                      <span className="bk-svc-main">
                        <span className="bk-svc-title">{s.title}</span>
                        <span className="bk-svc-dur">{s.duration}</span>
                      </span>
                      <span className="bk-svc-price">{s.price}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="bk-step-body">
          <button type="button" className="bk-back" onClick={() => setStep(1)}>
            ← Change treatment
          </button>
          <p className="bk-lead">
            <strong>{service?.title}</strong> · {service?.duration} · {service?.price}
          </p>

          {loadError && <p className="bk-error">{loadError}</p>}
          {!days && !loadError && <p className="bk-loading">Checking the diary…</p>}

          {days && openSlots.length === 0 && (
            <p className="bk-loading">
              No bookable times in the next two weeks — please try another treatment, or get in
              touch via the <Link href="/contact">contact page</Link>.
            </p>
          )}

          {days && openSlots.length > 0 && (
            <>
              <p className="bk-label">Pick a day</p>
              <div className="bk-days" role="group" aria-label="Choose a day">
                {days.map((d) => {
                  const disabled = d.slots.length === 0;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      className={`bk-chip${date === d.date ? " active" : ""}`}
                      disabled={disabled}
                      aria-pressed={date === d.date}
                      onClick={() => {
                        setDate(d.date);
                        setSlot("");
                      }}
                    >
                      {chipDay.format(new Date(`${d.date}T12:00:00Z`))}
                    </button>
                  );
                })}
              </div>

              {chosenDay && (
                <>
                  <p className="bk-label">Pick a time</p>
                  <div className="bk-slots" role="group" aria-label="Choose a time">
                    {chosenDay.slots.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`bk-slot${slot === s ? " active" : ""}`}
                        aria-pressed={slot === s}
                        onClick={() => setSlot(s)}
                      >
                        {slotTime.format(new Date(s))}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {slot && (
                <button
                  type="button"
                  className="bk-submit"
                  onClick={async () => {
                    // Fresh slots before the details step: the diary may have moved.
                    setRefreshing(true);
                    await loadAvailability(serviceSlug);
                    setRefreshing(false);
                    setStep(3);
                  }}
                  disabled={refreshing}
                >
                  {refreshing ? "Checking the diary…" : "Continue"}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="bk-step-body">
          <button type="button" className="bk-back" onClick={() => setStep(2)}>
            ← Change time
          </button>
          <p className="bk-lead">
            <strong>{service?.title}</strong> — {slot ? longWhen.format(new Date(slot)) : ""} (Leeds
            time)
          </p>
          {slotGone && (
            <p className="bk-error">
              That time was taken while you were typing — please pick another slot.
            </p>
          )}

          <div className="bk-form">
            <label className="bk-field">
              <span>Full name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} />
            </label>
            <label className="bk-field">
              <span>Phone (WhatsApp works)</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" maxLength={20} />
            </label>
            <label className="bk-field">
              <span>Email</span>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" inputMode="email" autoComplete="email" maxLength={200} />
            </label>
            <label className="bk-field">
              <span>
                Anything we should know? <em>(optional)</em>
              </span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={1000} />
            </label>
            <label className="bk-agree">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>
                I understand this booking is for a specific date and time, and that changes or
                cancellations need at least 24 hours&rsquo; notice.
              </span>
            </label>
          </div>

          {formError && <p className="bk-error">{formError}</p>}

          <button
            type="button"
            className="bk-submit"
            onClick={submit}
            disabled={submitting || slotGone || !agree || !name || !phone || !email}
          >
            {submitting ? "Holding your slot…" : `Hold my slot — deposit ${depositEstimate(serviceSlug)}`}
          </button>
          <p className="bk-small">
            We only use your details to manage your booking — see our{" "}
            <Link href="/privacy">privacy notice</Link>. Paying the deposit confirms the booking;
            the balance is due at your appointment.
          </p>
        </div>
      )}
    </div>
  );
}
