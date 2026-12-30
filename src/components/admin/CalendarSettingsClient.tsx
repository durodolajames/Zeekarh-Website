"use client";

import { useCallback, useEffect, useState } from "react";

type Rule = { day_of_week: number; open_time: string; close_time: string; is_active: boolean };
type Block = {
  id: string;
  block_date: string;
  start_time: string | null;
  end_time: string | null;
  repeat_weekly: boolean;
  reason: string | null;
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONFIRST = [1, 2, 3, 4, 5, 6, 0]; // Monday-first order of day_of_week values

/** Working hours + blocked days — the calendar's behind-the-scenes rules. */
export function CalendarSettingsClient() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blockDate, setBlockDate] = useState("");
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockWeekly, setBlockWeekly] = useState(false);
  const [blockReason, setBlockReason] = useState("");

  const load = useCallback(async () => {
    const [r, b] = await Promise.all([
      fetch("/api/admin/availability"),
      fetch("/api/admin/blocked"),
    ]);
    if (r.ok) setRules((await r.json()).rules);
    if (b.ok) setBlocks((await b.json()).blocks);
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
      setLoaded(true);
    })();
  }, [load]);

  const patchRule = (dow: number, patch: Partial<Rule>) => {
    setRules((rs) => rs.map((r) => (r.day_of_week === dow ? { ...r, ...patch } : r)));
    setSaved(false);
  };

  const saveHours = async () => {
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/availability", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rules }),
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

  const addBlock = async () => {
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/blocked", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        block_date: blockDate,
        start_time: blockStart || null,
        end_time: blockEnd || null,
        repeat_weekly: blockWeekly,
        reason: blockReason,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't add the block.");
      return;
    }
    setBlockDate("");
    setBlockStart("");
    setBlockEnd("");
    setBlockReason("");
    setBlockWeekly(false);
    void load();
  };
  const removeBlock = async (id: string) => {
    await fetch(`/api/admin/blocked?id=${id}`, { method: "DELETE" });
    void load();
  };

  if (!loaded) return <p className="admin-empty">Loading…</p>;

  return (
    <div className="admin-block">
      <section className="admin-block">
        <h2>Opening hours</h2>
        {MONFIRST.map((dow) => {
          const rule = rules.find((r) => r.day_of_week === dow) ?? { day_of_week: dow, open_time: "09:00", close_time: "17:00", is_active: false };
          return (
            <div key={dow} className="admin-inline-form">
              <span className="admin-day">{DAYS[dow]}</span>
              <label className="admin-toggle">
                <input
                  type="checkbox"
                  checked={rule.is_active}
                  onChange={(e) => patchRule(dow, { is_active: e.target.checked })}
                />
                <span>open</span>
              </label>
              <input
                type="time"
                value={rule.open_time}
                disabled={!rule.is_active}
                onChange={(e) => patchRule(dow, { open_time: e.target.value })}
              />
              <span className="admin-day-sep">to</span>
              <input
                type="time"
                value={rule.close_time}
                disabled={!rule.is_active}
                onChange={(e) => patchRule(dow, { close_time: e.target.value })}
              />
            </div>
          );
        })}
        {error && <p className="admin-error">{error}</p>}
        {saved && <p className="admin-ok">Saved — clients now see these hours.</p>}
        <button type="button" className="admin-submit" onClick={saveHours} disabled={busy}>
          {busy ? "Saving…" : "Save opening hours"}
        </button>
      </section>

      <section className="admin-block">
        <h2>Closed days & times</h2>
        <p className="admin-small">Holidays, errands, breaks — clients can’t book these, and existing bookings that overlap are refused at the database level.</p>
        <div className="admin-inline-form admin-block-form">
          <input type="date" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} />
          <input type="time" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} placeholder="from (optional)" />
          <input type="time" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} placeholder="to (optional)" />
          <input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Reason (holiday, training…)" />
          <label className="admin-toggle">
            <input type="checkbox" checked={blockWeekly} onChange={(e) => setBlockWeekly(e.target.checked)} />
            <span>every week</span>
          </label>
          <button type="button" className="admin-submit" onClick={addBlock} disabled={busy || !blockDate}>
            Block
          </button>
        </div>

        {blocks.length === 0 ? (
          <p className="admin-empty">Nothing blocked — the whole opening week is bookable.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr><th>Day</th><th>Time</th><th>Repeats</th><th>Reason</th><th></th></tr>
            </thead>
            <tbody>
              {blocks.map((b) => (
                <tr key={b.id}>
                  <td>{b.block_date}</td>
                  <td>{b.start_time ? `${b.start_time} – ${b.end_time}` : "whole day"}</td>
                  <td>{b.repeat_weekly ? "weekly" : "once"}</td>
                  <td>{b.reason ?? "—"}</td>
                  <td>
                    <button type="button" className="admin-mini" onClick={() => removeBlock(b.id)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
