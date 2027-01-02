"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { SERVICES, SERVICE_FILTERS, CONSULT_SLUG, type Service } from "@/data/services";
import { BookingPolicyModal } from "@/components/booking/BookingPolicyModal";
import { CategoryPillBar, type PillCategory } from "@/components/booking/CategoryPillBar";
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
type FieldErrors = Partial<Record<"name" | "phone" | "email", boolean>>;

/** localStorage flag: the policy modal auto-pops once per visitor, ever. */
const POLICY_SEEN_KEY = "zk_policy_seen_v1";
const STEP_LABELS = ["Treatment", "Calendar", "Details"] as const;

const slotTime = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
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
const dayNameFmt = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Europe/London",
});
const monthLongFmt = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "Europe/London" });
/** Slot strings are absolute ISO instants — grouping morning/afternoon needs
    the wall-clock hour in Europe/London, not the UTC hour in the string. */
const londonHourFmt = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: "Europe/London",
});
const londonHour = (iso: string) => Number(londonHourFmt.format(new Date(iso)));

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;
/** Cosmetic estimate for the button label; the API returns the exact deposit. */
const depositEstimate = (slug: string, list: Service[]) => {
  const s = list.find((x) => x.slug === slug);
  const m = s ? /\d+/.exec(s.price) : null;
  return m ? money((Number(m[0]) * 100) / 2) : "";
};
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

const pillItems: PillCategory[] = SERVICE_FILTERS.map((name) => ({ slug: name, name }));

/**
 * Booking wizard: Treatment → Calendar → Details → held-booking confirmation.
 * Slots come from the database availability engine via /api/availability;
 * the created booking is a pending_payment hold that self-expires.
 * Design: prototypes/zeekarh-booking-wizard.html (approved 2027-01-01), with
 * the Calendar step ported from the newer v2 prototype (two-week grid).
 */
export function BookingWizard({
  services,
  presetService,
}: {
  /** Live catalogue from the services table — the prices the owner edits in
      the admin. The static file is the fallback so the wizard always renders. */
  services: Service[];
  presetService?: string;
}) {
  const CATALOG = services.length > 0 ? services : SERVICES;
  const [step, setStep] = useState<1 | 2 | 3>(presetService && CATALOG.some((s) => s.slug === presetService) ? 2 : 1);
  const [serviceSlug, setServiceSlug] = useState(
    presetService && CATALOG.some((s) => s.slug === presetService) ? presetService : ""
  );
  const [cat, setCat] = useState("All");
  const [days, setDays] = useState<DayAvailability[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errs, setErrs] = useState<FieldErrors>({});
  const [agree, setAgree] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [holdEndsAt, setHoldEndsAt] = useState(0);
  const [nowTick, setNowTick] = useState(0);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const service = CATALOG.find((s) => s.slug === serviceSlug);
  const consult = CATALOG.find((s) => s.slug === CONSULT_SLUG);

  /** Open the policy modal and mark this visitor as having seen it — the
      auto-pop only ever fires once per browser. */
  const openPolicy = () => {
    try {
      window.localStorage.setItem(POLICY_SEEN_KEY, "1");
    } catch {
      /* private mode — the modal still opens, it just may auto-pop again */
    }
    setPolicyOpen(true);
  };

  const loadAvailability = useCallback(async (slug: string, opts?: { keep?: boolean }) => {
    // keep: re-verify (Continue) — show the stale diary while checking rather
    // than flashing an empty state; a fresh service pick clears it.
    if (!opts?.keep) setDays(null);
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
    if (!presetService || !CATALOG.some((s) => s.slug === presetService)) return;
    void (async () => {
      await loadAvailability(presetService);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The policy modal pops by itself the first time a visitor reaches the
  // details step — nobody completes a booking without being shown it. The
  // checkbox stays for everyone after that.
  useEffect(() => {
    if (step !== 3) return;
    void (async () => {
      await Promise.resolve();
      let seen = false;
      try {
        seen = window.localStorage.getItem(POLICY_SEEN_KEY) === "1";
      } catch {
        /* private mode */
      }
      if (!seen) openPolicy();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // The slot is re-verified when the user clicks Continue (see goToDetails),
  // not in an effect — slots only need refreshing on demand, never on render.

  // Hold countdown — driven by the API's holdMinutes, ticking only while a
  // confirmation is on screen. Computed from the clock, so tab sleeps can't
  // stretch the hold. (nowTick is set alongside the confirmation in submit();
  // the effect only starts the 1s interval.)
  useEffect(() => {
    if (!holdEndsAt) return;
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [holdEndsAt]);

  const pickService = (slug: string) => {
    setServiceSlug(slug);
    setDate("");
    setSlot("");
    setErrs({});
    setFormError("");
    setStep(2);
    void loadAvailability(slug);
  };

  const openDays = days?.filter((d) => d.slots.length > 0) ?? [];
  const chosenDay = days?.find((d) => d.date === date);
  // Computed at step 3 against the (re-verified) diary — drives the takeover warning.
  const slotGone = step === 3 && !!slot && !(chosenDay?.slots ?? []).includes(slot);
  const showDiary = !!days && openDays.length > 0;

  /** Continue into details re-verifies the slot against a fresh diary. */
  const goToDetails = async () => {
    setRefreshing(true);
    await loadAvailability(serviceSlug, { keep: true });
    setRefreshing(false);
    setStep(3);
  };

  const submit = async () => {
    const nextErrs: FieldErrors = {};
    if (name.trim().length < 2) nextErrs.name = true;
    if ((phone.match(/\d/g) ?? []).length < 7) nextErrs.phone = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) nextErrs.email = true;
    setErrs(nextErrs);
    const firstInvalid = (["name", "phone", "email"] as const).find((k) => nextErrs[k]);
    if (firstInvalid) {
      const ref = { name: nameRef, phone: phoneRef, email: emailRef }[firstInvalid];
      ref.current?.focus();
      return;
    }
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
          notes: notes.trim() || undefined,
          agreePolicy: agree,
        }),
      });
      const json = await res.json();
      if (res.status === 201) {
        const conf = json as Confirmation;
        setConfirmation(conf);
        setHoldEndsAt(Date.now() + conf.holdMinutes * 60_000);
        setNowTick(Date.now());
      } else {
        setFormError(json.error ?? "Something went wrong. Please try again.");
        if (json.code === "SLOT_TAKEN" || json.code === "SLOT_INVALID") {
          setSlot("");
          setStep(2);
          void loadAvailability(serviceSlug); // fresh diary — the taken slot is gone
        }
      }
    } catch {
      setFormError("Network problem — please try again.");
    }
    setSubmitting(false);
  };

  /** Full reset — "Book another treatment" (category filter stays). */
  const resetAll = () => {
    setStep(1);
    setServiceSlug("");
    setDays(null);
    setLoadError("");
    setDate("");
    setSlot("");
    setName("");
    setPhone("");
    setEmail("");
    setNotes("");
    setErrs({});
    setAgree(false);
    setSubmitting(false);
    setRefreshing(false);
    setFormError("");
    setConfirmation(null);
    setHoldEndsAt(0);
    setNowTick(0);
  };

  /* ---------- derived calendar + slot data (step 2) ---------- */

  const monthTitle = (() => {
    if (!days?.length) return "";
    const m0 = monthLongFmt.format(new Date(`${days[0].date}T12:00:00Z`));
    const mL = monthLongFmt.format(new Date(`${days[days.length - 1].date}T12:00:00Z`));
    return m0 === mL ? m0 : `${m0} – ${mL}`;
  })();

  // Two-week grid, Monday-first: blanks before the 1st, closed days (missing
  // from the diary) blank, sold-out days muted, open days plain buttons.
  const calCells: ReactNode[] = [];
  if (showDiary && days) {
    const byDate = new Map(days.map((d) => [d.date, d]));
    const start = new Date(`${days[0].date}T12:00:00Z`);
    const offset = (start.getUTCDay() + 6) % 7;
    for (let i = 0; i < offset; i++) {
      calCells.push(<span key={`blank-${i}`} className="bk-cal-blank" aria-hidden="true" />);
    }
    for (let d = 0; d < days.length; d++) {
      const dt = new Date(start.getTime() + d * 86_400_000);
      const iso = dt.toISOString().slice(0, 10);
      const day = byDate.get(iso);
      if (!day) {
        calCells.push(
          <span key={iso} className="bk-cal-blank" aria-hidden="true">
            <span className="bk-cal-n">{dt.getUTCDate()}</span>
          </span>
        );
        continue;
      }
      const label = dayNameFmt.format(dt);
      if (day.slots.length === 0) {
        calCells.push(
          <span key={iso} className="bk-cal-cell bk-cal-none">
            <span className="bk-cal-n" aria-hidden="true">{dt.getUTCDate()}</span>
            <span className="bk-vh">— {label}, fully booked</span>
          </span>
        );
        continue;
      }
      calCells.push(
        <button
          key={iso}
          type="button"
          className="bk-cal-cell"
          aria-pressed={date === iso}
          aria-label={`${label}, ${day.slots.length} ${day.slots.length === 1 ? "slot" : "slots"}`}
          onClick={() => {
            setDate(iso);
            setSlot("");
          }}
        >
          <span className="bk-cal-n" aria-hidden="true">{dt.getUTCDate()}</span>
        </button>
      );
    }
  }

  const morningSlots = chosenDay?.slots.filter((s) => londonHour(s) < 12) ?? [];
  const afternoonSlots = chosenDay?.slots.filter((s) => londonHour(s) >= 12) ?? [];
  const scarce = !!chosenDay && chosenDay.slots.length <= 2;
  const scarceTag = chosenDay?.slots.length === 1 ? "last one" : "2 left";
  const chosenDayLabel = chosenDay ? dayNameFmt.format(new Date(`${chosenDay.date}T12:00:00Z`)) : "";

  const slotPill = (s: string) => (
    <button key={s} type="button" className="bk-slot" aria-pressed={slot === s} onClick={() => setSlot(s)}>
      <span className="bk-slot-time">{slotTime.format(new Date(s))}</span>
      {scarce ? <span className="bk-slot-tag">{scarceTag}</span> : null}
    </button>
  );

  const holdTotalSec = confirmation ? confirmation.holdMinutes * 60 : 0;
  const holdLeft = holdEndsAt
    ? Math.max(0, Math.min(holdTotalSec, Math.floor((holdEndsAt - nowTick) / 1000)))
    : 0;
  const holdFrac = holdTotalSec > 0 ? holdLeft / holdTotalSec : 0;

  /* ---------- render ---------- */

  const groups = cat === "All" ? SERVICE_FILTERS.filter((c) => c !== "All") : [cat];

  const stepPanes = (
    <>
      {step === 1 && (
        <>
          <h3 className="bk-vh">Choose your treatment</h3>
          {consult && (
            <button type="button" className="bk-consult" onClick={() => pickService(CONSULT_SLUG)}>
              <span>
                <span className="bk-consult-tag">New here?</span>
                <span className="bk-consult-title">New Client Consultation &amp; Treatment</span>
                <span className="bk-consult-sub">
                  We assess your skin and finish with a 45-min express facial — the easy first visit.
                </span>
              </span>
              <span className="bk-consult-price">
                {consult.price}
                <small>{consult.duration}</small>
              </span>
            </button>
          )}
          <CategoryPillBar items={pillItems} activeSlug={cat} onSelect={setCat} />
          {groups.map((c) => {
            const list = CATALOG.filter((s) => s.category === c && s.slug !== CONSULT_SLUG);
            if (list.length === 0) return null;
            return (
              <section key={c}>
                <p className="bk-cat-name">{c}</p>
                <ul className="bk-svc-list">
                  {list.map((s) => (
                    <li key={s.slug}>
                      <button type="button" className="bk-svc" onClick={() => pickService(s.slug)}>
                        <span className="bk-svc-main">
                          <span className="bk-svc-title">{s.title}</span>
                          <span className="bk-svc-meta">
                            <span className="bk-svc-dur">{s.duration}</span>
                            {s.tag ? <span className="bk-svc-note">· {s.tag}</span> : null}
                          </span>
                        </span>
                        <span className="bk-svc-end">
                          <span className="bk-svc-price">{s.price}</span>
                          <svg className="bk-svc-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path d="M9 6l6 6-6 6" />
                          </svg>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </>
      )}

      {step === 2 && (
        <>
          <button type="button" className="bk-back" onClick={() => setStep(1)}>
            ← Change treatment
          </button>
          {service && (
            <p className="bk-ctx-chip">
              Booking <strong>{service.title}</strong> · {service.duration} · {service.price}
            </p>
          )}
          {formError && <p className="bk-error" role="alert">{formError}</p>}
          {loadError && <p className="bk-error" role="alert">{loadError}</p>}
          {!days && !loadError && <p className="bk-loading">Checking the diary…</p>}
          {days && openDays.length === 0 && (
            <p className="bk-loading">
              No bookable times in the next two weeks — please try another treatment, or get in
              touch via the <Link href="/contact">contact page</Link>.
            </p>
          )}

          {showDiary && (
            <>
              <p className="bk-cal-month">
                {monthTitle} · {days?.length ?? 0} days
              </p>
              <div className="bk-cal" role="group" aria-label="Choose a day">
                {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
                  <span key={d} className="bk-cal-dow" aria-hidden="true">
                    {d}
                  </span>
                ))}
                {calCells}
              </div>

              {chosenDay && (
                <>
                  <p className="bk-label">Pick a time · {chosenDayLabel}</p>
                  <div className="bk-slots" role="group" aria-label="Choose a time">
                    {morningSlots.length > 0 && (
                      <>
                        <p className="bk-cat-name">Morning</p>
                        {morningSlots.map(slotPill)}
                      </>
                    )}
                    {afternoonSlots.length > 0 && (
                      <>
                        <p className="bk-cat-name">Afternoon</p>
                        {afternoonSlots.map(slotPill)}
                      </>
                    )}
                  </div>
                </>
              )}

              {slot && (
                <button type="button" className="bk-submit" onClick={goToDetails} disabled={refreshing}>
                  {refreshing ? "Checking the diary…" : `Continue — ${longWhen.format(new Date(slot))}`}
                </button>
              )}
              <p className="bk-diary-note">Times are UK time — days without openings can&rsquo;t be selected.</p>
            </>
          )}
        </>
      )}

      {step === 3 && (
        <div className="bk-detail-grid">
          <div>
            <button type="button" className="bk-back" onClick={() => setStep(2)}>
              ← Change time
            </button>
            <p className="bk-lead">Nearly there — your details, and a quick safety check.</p>
            {slotGone && (
              <p className="bk-error" role="alert">
                That time was taken while you were reading — please pick another slot.
              </p>
            )}
            <div className="bk-form">
              <label className="bk-field" htmlFor="bk-name">
                <span>Full name</span>
                <input
                  id="bk-name"
                  ref={nameRef}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={120}
                  aria-invalid={errs.name ? true : undefined}
                  aria-describedby="bk-name-err"
                />
                <p className={`bk-field-error${errs.name ? " show" : ""}`} id="bk-name-err" role="alert">
                  Please tell us your name.
                </p>
              </label>
              <label className="bk-field" htmlFor="bk-phone">
                <span>Phone (WhatsApp works)</span>
                <input
                  id="bk-phone"
                  ref={phoneRef}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={20}
                  aria-invalid={errs.phone ? true : undefined}
                  aria-describedby="bk-phone-err"
                />
                <p className={`bk-field-error${errs.phone ? " show" : ""}`} id="bk-phone-err" role="alert">
                  That phone number doesn&rsquo;t look complete.
                </p>
              </label>
              <label className="bk-field" htmlFor="bk-email">
                <span>Email</span>
                <input
                  id="bk-email"
                  ref={emailRef}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={200}
                  aria-invalid={errs.email ? true : undefined}
                  aria-describedby="bk-email-err"
                />
                <p className={`bk-field-error${errs.email ? " show" : ""}`} id="bk-email-err" role="alert">
                  That email address doesn&rsquo;t look right.
                </p>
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
                  I&rsquo;ve read and agree to the{" "}
                  <button
                    type="button"
                    className="bk-policy-link"
                    onClick={(e) => {
                      // Inside a <label> — stop the click from toggling the checkbox.
                      e.preventDefault();
                      openPolicy();
                    }}
                  >
                    booking policy
                  </button>{" "}
                  — 50% deposit at booking, free changes until 24 hours before.
                </span>
              </label>
            </div>
            {formError && <p className="bk-error" role="alert">{formError}</p>}
            <button
              type="button"
              className="bk-submit bk-block"
              onClick={submit}
              disabled={submitting || slotGone || !agree}
            >
              {submitting ? "Holding your slot…" : `Hold my slot — deposit ${depositEstimate(serviceSlug, CATALOG)}`}
            </button>
            <p className="bk-small">
              We only use your details to manage your booking — see our <Link href="/privacy">privacy notice</Link>.
              Paying the deposit confirms the booking; the balance is due at your appointment.
            </p>
          </div>
          <aside className="bk-rail" aria-label="Booking summary">
            <p className="bk-rail-title">Your booking</p>
            <p className="bk-rail-treatment">{service?.title}</p>
            <p className="bk-rail-when">
              {slot ? `${longWhen.format(new Date(slot))} (Leeds time)` : ""}
            </p>
            <dl className="bk-rail-rows">
              <div>
                <dt>Duration</dt>
                <dd>{service?.duration}</dd>
              </div>
              <div>
                <dt>Treatment</dt>
                <dd>{service?.price}</dd>
              </div>
              <div className="bk-deposit">
                <dt>Deposit</dt>
                <dd>{depositEstimate(serviceSlug, CATALOG)}</dd>
              </div>
            </dl>
            <p className="bk-rail-note">
              The deposit holds your slot and comes off the treatment price. Free to move or cancel
              with 24 hours&rsquo; notice —{" "}
              <button type="button" className="bk-policy-link" onClick={openPolicy}>
                read the full policy
              </button>.
            </p>
            <button type="button" className="bk-rail-change" onClick={() => setStep(2)}>
              Change time
            </button>
          </aside>
        </div>
      )}
    </>
  );

  const confirmPane = confirmation && (
    <div className="bk-confirm" role="status">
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
        <a className="bk-submit bk-block bk-pay-btn" href={confirmation.checkoutUrl}>
          Pay {money(confirmation.depositPence)} deposit now
        </a>
      ) : null}
      <div className="bk-hold">
        <p>
          {/* The ticking mm:ss would chatter screen readers inside the live
              region — sighted users get the countdown, SR users the static fact. */}
          <span className="bk-vh">Your slot is held for {confirmation.holdMinutes} minutes.</span>
          <span aria-hidden="true">
            {confirmation.checkoutUrl ? (
              holdLeft > 0 ? (
                <>
                  Your slot is held for <strong>{mmss(holdLeft)}</strong>. Paying the deposit
                  confirms the booking — free to move or cancel with 24 hours&rsquo; notice.
                </>
              ) : (
                <>
                  The hold has expired — the slot may have been released. If payment doesn&rsquo;t
                  go through, please book again.
                </>
              )
            ) : holdLeft > 0 ? (
              <>
                Your slot is held for <strong>{mmss(holdLeft)}</strong>. Deposit payment by card is
                the very next feature on this page — we&rsquo;ll email {email || "you"} your
                details either way.
              </>
            ) : (
              <>The hold has expired — please book again to pick a fresh slot.</>
            )}
          </span>
        </p>
        <div className="bk-hold-bar" aria-hidden="true">
          <span style={{ transform: `scaleX(${holdFrac})` }} />
        </div>
      </div>
      <p className="bk-small">
        Need to move or cancel later? <Link href="/book/manage">Manage your booking</Link> with your
        reference and phone number.
      </p>
      <button type="button" className="bk-submit" onClick={resetAll}>
        Book another treatment
      </button>
    </div>
  );

  return (
    <div className="bk-card">
      <BookingPolicyModal
        open={policyOpen}
        onAgree={() => setAgree(true)}
        onClose={() => setPolicyOpen(false)}
      />
      <header className="bk-wiz-head">
        <div className="bk-bar" aria-hidden="true">
          <span className="bk-bar-fill" style={{ transform: `scaleX(${Math.min(step, 3) / 3})` }} />
        </div>
        <ol className="bk-steps" aria-label="Booking progress">
          {STEP_LABELS.map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            return (
              <li
                key={label}
                className={`bk-step${step === n ? " active" : ""}${step > n ? " done" : ""}`}
                aria-current={step === n ? "step" : undefined}
              >
                <span className="bk-step-num">
                  <span className="bk-n">{n}</span>
                  <svg className="bk-tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path d="M5 13l4 4 10-11" />
                  </svg>
                </span>
                <span className="bk-step-word">{label}</span>
              </li>
            );
          })}
        </ol>
      </header>
      {confirmPane ? (
        <div className="bk-narrow">
          <div className="bk-pane" key="confirm">
            {confirmPane}
          </div>
        </div>
      ) : (
        <div className={`bk-pane${step === 3 ? "" : " bk-narrow"}`} key={step}>
          {stepPanes}
        </div>
      )}
    </div>
  );
}
