"use client";

import { useEffect, useState } from "react";

type Settings = {
  deposit_mode?: string;
  deposit_percent?: number;
  deposit_flat_pence?: number;
  cancellation_cutoff_hours?: number;
  min_lead_hours?: number;
  pending_payment_ttl_minutes?: number;
};

/** Booking rules the owner can tune without touching SQL. */
export function SettingsClient() {
  const [s, setS] = useState<Settings>({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/admin/settings");
      if (res.ok) setS((await res.json()).settings);
      setLoaded(true);
    })();
  }, []);

  const save = async () => {
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deposit_mode: s.deposit_mode,
        deposit_percent: s.deposit_percent,
        deposit_flat_pence: s.deposit_flat_pence,
        cancellation_cutoff_hours: s.cancellation_cutoff_hours,
        min_lead_hours: s.min_lead_hours,
        pending_payment_ttl_minutes: s.pending_payment_ttl_minutes,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't save.");
      return;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const set = (patch: Partial<Settings>) => {
    setS((cur) => ({ ...cur, ...patch }));
    setSaved(false);
  };

  if (!loaded) return <p className="admin-empty">Loading…</p>;

  return (
    <div className="admin-block">
      {error && <p className="admin-error">{error}</p>}
      {saved && <p className="admin-ok">Saved — new bookings follow these rules immediately.</p>}

      <h2>Deposits</h2>
      <div className="admin-inline-form">
        <label className="admin-toggle">
          <input
            type="radio"
            checked={s.deposit_mode !== "flat"}
            onChange={() => set({ deposit_mode: "percent" })}
          />
          <span>Percentage</span>
        </label>
        <label className="admin-toggle">
          <input
            type="radio"
            checked={s.deposit_mode === "flat"}
            onChange={() => set({ deposit_mode: "flat" })}
          />
          <span>Flat amount</span>
        </label>
        {s.deposit_mode === "flat" ? (
          <label className="bk-field"><span>Flat deposit (£)</span>
            <input
              inputMode="numeric"
              value={s.deposit_flat_pence !== undefined ? s.deposit_flat_pence / 100 : ""}
              onChange={(e) => set({ deposit_flat_pence: Math.round(Number(e.target.value || 0) * 100) })}
            />
          </label>
        ) : (
          <label className="bk-field"><span>Deposit (%)</span>
            <input
              inputMode="numeric"
              value={s.deposit_percent ?? ""}
              onChange={(e) => set({ deposit_percent: Number(e.target.value || 0) })}
            />
          </label>
        )}
      </div>

      <h2>Booking rules</h2>
      <div className="admin-form">
        <label className="bk-field"><span>Minimum notice for online bookings (hours)</span>
          <input inputMode="numeric" value={s.min_lead_hours ?? ""} onChange={(e) => set({ min_lead_hours: Number(e.target.value || 0) })} />
        </label>
        <label className="bk-field"><span>Cancellation / move cutoff (hours)</span>
          <input inputMode="numeric" value={s.cancellation_cutoff_hours ?? ""} onChange={(e) => set({ cancellation_cutoff_hours: Number(e.target.value || 0) })} />
        </label>
        <label className="bk-field"><span>Unpaid hold expires after (minutes)</span>
          <input inputMode="numeric" value={s.pending_payment_ttl_minutes ?? ""} onChange={(e) => set({ pending_payment_ttl_minutes: Number(e.target.value || 0) })} />
        </label>
      </div>
      <p className="admin-small">
        Online bookings need this much notice before the appointment; within the cutoff, clients must
        contact you directly (the admin panel can always override).
      </p>

      <button type="button" className="admin-submit" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save settings"}
      </button>
    </div>
  );
}
