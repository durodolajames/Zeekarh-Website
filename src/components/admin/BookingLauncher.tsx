"use client";

import { useState } from "react";
import { SERVICES, type Service } from "@/data/services";

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

/** Desk/walk-in booking launcher: client + treatment + time + money taken. */
export function BookingLauncher({
  services = SERVICES, // live catalogue from the page; static file as fallback
  onClose,
  prefillDate,
  prefillTime,
  onCreated,
}: {
  services?: Service[];
  onClose: () => void;
  prefillDate?: string;
  prefillTime?: string;
  onCreated?: () => void;
}) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [slug, setSlug] = useState("");
  const [payMode, setPayMode] = useState<"later" | "deposit" | "full">("later");
  const [method, setMethod] = useState("cash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<string | null>(null);

  // Defaults computed once at mount (no state-in-effect).
  const [date, setDate] = useState(() => prefillDate ?? (() => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  })());
  const [time, setTime] = useState(() => prefillTime ?? (() => {
    const q = new Date(Date.now() + 15 * 60_000);
    return `${String(q.getHours()).padStart(2, "0")}:${String(Math.floor(q.getMinutes() / 15) * 15).padStart(2, "0")}`;
  })());

  const priceOf = () => {
    const s = services.find((x) => x.slug === slug);
    const m = s ? /\d+/.exec(s.price) : null;
    return m ? Number(m[0]) * 100 : 0;
  };

  const submit = async () => {
    setError("");
    setBusy(true);
    const slot = new Date(`${date}T${time}:00`);
    const res = await fetch("/api/admin/bookings/create-for-client", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, name, email, slug, slot: slot.toISOString(), payMode, method }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't create the booking.");
      return;
    }
    setCreated(json.reference);
    onCreated?.();
    setTimeout(onClose, 2500);
  };

  return (
    <div className="admin-drawer-wrap" onClick={onClose}>
      <div className="admin-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="admin-drawer-head">
          <h3>New booking (phone / walk-in)</h3>
          <button type="button" className="admin-mini" onClick={onClose}>Close</button>
        </div>

        {created ? (
          <div className="admin-drawer-body">
            <p className="admin-ok">Booked — reference <strong>{created}</strong>. It&apos;s in the diary as confirmed.</p>
          </div>
        ) : (
          <div className="admin-drawer-body">
            <p className="admin-label">Client</p>
            <div className="admin-form">
              <label className="bk-field"><span>Phone</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="07…" />
              </label>
              <label className="bk-field"><span>Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="bk-field"><span>Email (optional)</span>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
              </label>
            </div>

            <p className="admin-label">Treatment</p>
            <select className="admin-select" value={slug} onChange={(e) => setSlug(e.target.value)}>
              <option value="">Choose…</option>
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>{s.title} — {s.duration} · {s.price}</option>
              ))}
            </select>

            <p className="admin-label">Date & time</p>
            <div className="admin-inline-form">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <input type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} />
            </div>

            <p className="admin-label">Money taken now</p>
            <div className="admin-inline-form">
              <select value={payMode} onChange={(e) => setPayMode(e.target.value as "later" | "deposit" | "full")}>
                <option value="later">Pay later (hold)</option>
                <option value="deposit">Deposit now</option>
                <option value="full">Full amount now</option>
              </select>
              {payMode !== "later" && (
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="transfer">Bank transfer</option>
                  <option value="card">Card machine</option>
                </select>
              )}
            </div>

            {error && <p className="admin-error">{error}</p>}
            <button
              type="button"
              className="admin-submit"
              disabled={busy || !phone || !name || !slug || !date || !time}
              onClick={submit}
            >
              {busy ? "Booking…" : `Book it${payMode === "deposit" ? ` — deposit ${money(priceOf() / 2)}` : payMode === "full" ? ` — full ${money(priceOf())}` : ""}`}
            </button>
            <p className="admin-small">Desk bookings are confirmed immediately; the diary refuses double-bookings automatically.</p>
          </div>
        )}
      </div>
    </div>
  );
}
