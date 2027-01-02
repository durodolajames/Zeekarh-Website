"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookingLauncher } from "@/components/admin/BookingLauncher";
import type { Service } from "@/data/services";

type GanttBooking = {
  id: string;
  reference: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  payment_status: string;
  total_pence: number;
  clients: { full_name: string; phone: string } | null;
  services: { name: string } | null;
};
type GanttBlock = { id: string; start_time: string | null; end_time: string | null; repeat_weekly: boolean; reason: string | null };

const PX_PER_HOUR = 72;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

const pad = (n: number) => String(n).padStart(2, "0");
const londonToday = () => {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};
const addDays = (day: string, n: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const hm = (iso: string) => {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/London" }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h + m / 60;
};
const pretty = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

type Prefill = { date: string; time: string } | null;

/** Fresha-style day gantt: hour gutter, status bars, hatched blocks, NOW line, click-to-book. */
export function TimelineGantt({ services }: { services?: Service[] }) {
  const [date, setDate] = useState(londonToday());
  const [data, setData] = useState<{
    working: { open: string; close: string } | null;
    bookings: GanttBooking[];
    blocks: GanttBlock[];
  } | null>(null);
  const [weekCounts, setWeekCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [prefill, setPrefill] = useState<Prefill>(null);
  const [picked, setPicked] = useState<GanttBooking | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/timeline?date=${date}`);
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [date]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  // Week strip load bars — one ranged query for the 3 days either side.
  useEffect(() => {
    let live = true;
    void (async () => {
      const res = await fetch(`/api/admin/timeline?week=${date}`);
      if (!res.ok) return;
      const json = (await res.json()) as { counts?: Record<string, number> };
      if (live && json.counts) setWeekCounts(json.counts);
    })();
    return () => {
      live = false;
    };
  }, [date]);

  const isToday = date === londonToday();
  const dow = new Date(`${date}T12:00:00Z`).getDay();

  const open = data?.working ? Number(data.working.open.slice(0, 2)) + Number(data.working.open.slice(3, 5)) / 60 : 9;
  const close = data?.working ? Number(data.working.close.slice(0, 2)) + Number(data.working.close.slice(3, 5)) / 60 : 17;
  const startHour = Math.max(6, Math.floor(open) - 1);
  const endHour = Math.min(23, Math.ceil(close) + 1);
  const hours: number[] = [];
  for (let h = startHour; h <= endHour; h++) hours.push(h);
  const height = (endHour - startHour) * PX_PER_HOUR;
  const top = (decimalHour: number) => (decimalHour - startHour) * PX_PER_HOUR;

  const nowH = isToday
    ? Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/London" }).format(new Date())) +
      Number(new Intl.DateTimeFormat("en-GB", { minute: "2-digit", timeZone: "Europe/London" }).format(new Date())) / 60
    : null;

  const onGapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!data?.working) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = startHour * 60 + ((e.clientY - rect.top) / PX_PER_HOUR) * 60;
    const snapped = Math.round(minutes / 15) * 15;
    const openMin = open * 60;
    const closeMin = close * 60;
    if (snapped < openMin || snapped >= closeMin) return;
    const h = Math.floor(snapped / 60) % 24;
    const m = snapped % 60;
    setPicked(null);
    setPrefill({ date, time: `${pad(h)}:${pad(m)}` });
  };

  const blockOverlay = (b: GanttBlock) => {
    if (b.start_time == null || b.end_time == null) {
      return { top: 0, height, label: b.reason ?? "Blocked" };
    }
    const s = Number(b.start_time.slice(0, 2)) + Number(b.start_time.slice(3, 5)) / 60;
    const e = Number(b.end_time.slice(0, 2)) + Number(b.end_time.slice(3, 5)) / 60;
    return {
      top: top(Math.max(s, startHour)),
      height: Math.min(e, endHour) > Math.max(s, startHour) ? (Math.min(e, endHour) - Math.max(s, startHour)) * PX_PER_HOUR : 0,
      label: b.reason ?? "Blocked",
    };
  };

  const listLabel = `${DAY_NAMES[dow]} · ${date}`;

  return (
    <>
      <div className="admin-toolbar">
        <div className="admin-filters">
          <button type="button" className="admin-mini" onClick={() => setDate(addDays(date, -1))}>‹</button>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button type="button" className="admin-mini" onClick={() => setDate(addDays(date, 1))}>›</button>
          <button type="button" className="admin-mini" onClick={() => setDate(londonToday())}>Today</button>
          <span className="admin-day">{pretty(date)}</span>
        </div>
        <button type="button" className="admin-submit" onClick={() => setPrefill({ date, time: `${pad(open)}:00` })}>
          + New booking
        </button>
      </div>

      <div className="weekstrip" role="group" aria-label="Pick a day">
        {[-3, -2, -1, 0, 1, 2, 3].map((n) => {
          const dayIso = addDays(date, n);
          const dt = new Date(`${dayIso}T12:00:00Z`);
          const count = weekCounts[dayIso] ?? 0;
          return (
            <button
              key={dayIso}
              type="button"
              className={`wk${dayIso === date ? " active" : ""}`}
              aria-pressed={dayIso === date}
              aria-label={`${DAY_NAMES[dt.getUTCDay()]}, ${count} booking${count === 1 ? "" : "s"}`}
              onClick={() => setDate(dayIso)}
            >
              <span className="wk-d">{DAY_NAMES[dt.getUTCDay()].slice(0, 3)}</span>
              <span className="wk-n">{dt.getUTCDate()}</span>
              <span className="wk-load" aria-hidden="true">
                <i style={{ width: `${Math.min(count * 34, 100)}%` }} />
              </span>
            </button>
          );
        })}
      </div>

      {loading && <p className="admin-empty">Loading the diary…</p>}
      {data && !data.working && <p className="admin-empty">{DAY_NAMES[dow]}s are marked closed — open them under Calendar settings.</p>}

      {data?.working && (
        <div className="admin-scroll">
          <div className="tl-wrap" style={{ height: height + 20 }}>
            <div className="tl-gutter">
              {hours.map((h) => (
                <div key={h} className="tl-hour" style={{ top: top(h) }}>
                  {pad(h)}:00
                </div>
              ))}
            </div>
            <div className="tl-grid" style={{ height }} onClick={onGapClick} title="Click an empty slot to book">
              {hours.map((h) => (
                <div key={h} className="tl-line" style={{ top: top(h) }} />
              ))}
              {(data.working ? [data.working] : []).flatMap((w) => {
                const o = Number(w.open.slice(0, 2)) + Number(w.open.slice(3, 5)) / 60;
                const c = Number(w.close.slice(0, 2)) + Number(w.close.slice(3, 5)) / 60;
                const parts: React.ReactNode[] = [];
                if (o > startHour) {
                  parts.push(
                    <div key="dim-top" className="tl-dim" style={{ top: 0, height: top(o) }}>
                      closed
                    </div>
                  );
                }
                if (c < endHour) {
                  parts.push(
                    <div key="dim-bottom" className="tl-dim" style={{ top: top(c), height: height - top(c) }}>
                      closed
                    </div>
                  );
                }
                return parts;
              })}
              {(data.blocks ?? []).map((b) => {
                const o = blockOverlay(b);
                if (!o.height) return null;
                return (
                  <div key={b.id} className="tl-block" style={{ top: o.top, height: o.height }}>
                    {o.label}
                  </div>
                );
              })}
              {nowH !== null && nowH >= startHour && nowH <= endHour && (
                <div className="tl-now" style={{ top: top(nowH) }}>
                  <span className="tl-now-dot" />
                </div>
              )}
              {(data.bookings ?? []).map((b: GanttBooking) => {
                const s = hm(b.scheduled_at);
                const hgt = Math.max(b.duration_minutes / 60, 0.6) * PX_PER_HOUR - 6;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`tl-bar tl-${b.status}`}
                    style={{ top: top(s) + 3, height: hgt }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPicked(b);
                    }}
                    title={`${b.clients?.full_name ?? ""} — ${b.services?.name ?? ""}`}
                  >
                    <strong>{b.clients?.full_name ?? "Booking"}</strong>
                    <span>{b.services?.name ?? ""} · {money(b.total_pence)}</span>
                    <span className={`admin-pill ${b.status}`}>{b.status.replace(/_/g, " ")}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {data && (data.bookings ?? []).length > 0 && (
        <div className="admin-block">
          <h2>{listLabel}</h2>
          <table className="admin-table">
            <thead>
              <tr><th>Time</th><th>Client</th><th>Treatment</th><th>Status</th><th>Payment</th><th>Total</th></tr>
            </thead>
            <tbody>
              {(data.bookings ?? [])
                .slice()
                .sort((a: GanttBooking, b: GanttBooking) => a.scheduled_at.localeCompare(b.scheduled_at))
                .map((b: GanttBooking) => (
                  <tr key={b.id}>
                    <td>{new Date(b.scheduled_at).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London" })}</td>
                    <td>
                      {b.clients?.full_name ?? "—"}
                      <span className="admin-sub">{b.clients?.phone ?? ""} · {b.reference}</span>
                    </td>
                    <td>{b.services?.name ?? "—"}</td>
                    <td><span className={`admin-pill ${b.status}`}>{b.status.replace(/_/g, " ")}</span></td>
                    <td><span className={`admin-pill ${b.payment_status}`}>{b.payment_status.replace(/_/g, " ")}</span></td>
                    <td>{money(b.total_pence)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {picked && (
        <div className="admin-drawer-wrap" onClick={() => setPicked(null)}>
          <div className="admin-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-head">
              <h3>{picked.clients?.full_name ?? "Booking"} — {picked.services?.name ?? ""}</h3>
              <button type="button" className="admin-mini" onClick={() => setPicked(null)}>Close</button>
            </div>
            <div className="admin-drawer-body">
              <p className="admin-empty">
                {new Date(picked.scheduled_at).toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/London" })}
                {" · "}{money(picked.total_pence)} · {picked.payment_status.replace(/_/g, " ")}
              </p>
              <p className="admin-small">Full actions (payments, reschedule, notes) live on the Bookings page — search {picked.reference}.</p>
              <Link className="admin-submit" href={`/admin/bookings?open=${picked.id}`}>
                Manage in Bookings
              </Link>
            </div>
          </div>
        </div>
      )}

      {prefill && (
        <BookingLauncher
          services={services}
          prefillDate={prefill.date}
          prefillTime={prefill.time}
          onCreated={() => {
            setPrefill(null);
            void load();
          }}
          onClose={() => setPrefill(null)}
        />
      )}
    </>
  );
}
