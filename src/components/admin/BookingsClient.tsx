"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookingLauncher } from "@/components/admin/BookingLauncher";

type Booking = {
  id: string;
  reference: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string;
  payment_status: string;
  total_pence: number;
  deposit_pence: number;
  amount_paid_pence: number;
  balance_pence: number;
  services: { name: string } | null;
  clients: { full_name: string; phone: string } | null;
};

type Payment = { id: string; provider: string; provider_ref: string; amount_pence: number; status: string; created_at: string };

type Detail = Booking & {
  client_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  services: { slug: string; name: string } | null;
  clients: { id: string; full_name: string; phone: string; email: string | null } | null;
  booking_items: { id: string; name: string; price_pence: number; duration_minutes: number }[];
  payments: Payment[];
};

const slotTime = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London" });
const longWhen = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London" });
const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

const waLink = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/[^\d]/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Primary next action for a booking, by status. */
const nextAction = (b: { status: string; balance_pence: number }) => {
  if (b.status === "pending_payment") return { action: "confirm", label: "Confirm booking" };
  if (b.status === "confirmed" && b.balance_pence > 0) return { action: "complete", label: `Complete & collect ${money(b.balance_pence)}` };
  if (b.status === "confirmed") return { action: "complete", label: "Mark completed" };
  if (b.status === "in_progress") return { action: "complete", label: "Mark completed" };
  return null;
};

export function BookingsClient() {
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [statusFilter, setStatusFilter] = useState("live");
  const [query, setQuery] = useState("");
  const [listError, setListError] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"overview" | "money" | "history">("overview");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleAt, setRescheduleAt] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("cash");
  const [launcherOpen, setLauncherOpen] = useState(false);

  const loadList = useCallback(async () => {
    setListError("");
    const p = new URLSearchParams({ limit: "100" });
    if (statusFilter === "live") p.set("status", "pending_payment,confirmed,in_progress");
    if (statusFilter === "completed") p.set("status", "completed,no_show,cancelled");
    if (query.trim()) p.set("q", query.trim());
    const res = await fetch(`/api/admin/bookings?${p}`);
    if (res.ok) setRows((await res.json()).bookings);
    else setListError((await res.json().catch(() => ({}))).error ?? "Couldn't load bookings.");
  }, [statusFilter, query]);

  const openDrawer = useCallback((b: Detail) => {
    setDetail(b);
    setDrawerTab("overview");
    setActionError("");
    setRescheduleOpen(false);
    setAdminNotes(b.admin_notes ?? "");
    setPayAmount(String(Math.max(b.deposit_pence - b.amount_paid_pence, b.balance_pence > 0 ? b.balance_pence : 0, 0) / 100 || ""));
    if (typeof window !== "undefined") window.history.replaceState(null, "", `/admin/bookings?open=${b.id}`);
  }, []);

  const closeDrawer = useCallback(() => {
    setDetail(null);
    if (typeof window !== "undefined") window.history.replaceState(null, "", "/admin/bookings");
    void (async () => {
      await loadList();
    })();
  }, [loadList]);

  useEffect(() => {
    void (async () => {
      await loadList();
    })();
  }, [loadList]);

  // Auto-open a drawer from ?open=<id> (e.g. arriving from the diary page).
  const openParam = searchParams.get("open");
  useEffect(() => {
    if (!openParam) return;
    void (async () => {
      const res = await fetch(`/api/admin/bookings/${openParam}`);
      if (res.ok) openDrawer((await res.json()).booking);
    })();
  }, [openParam, openDrawer]);

  const doAction = async (action: string, extra: Record<string, unknown> = {}) => {
    if (!detail) return;
    setActionError("");
    setDetailBusy(true);
    const res = await fetch(`/api/admin/bookings/${detail.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    setDetailBusy(false);
    if (!res.ok) {
      setActionError(json.error ?? "Action failed.");
      return;
    }
    if (action === "reschedule") {
      setNotice("Moved.");
    }
    const fresh = await fetch(`/api/admin/bookings/${detail.id}`);
    if (fresh.ok) {
      const json2 = await fresh.json();
      setDetail(json2.booking);
      setAdminNotes(json2.booking.admin_notes ?? "");
    }
    void loadList();
  };

  const [noteSaved, setNoteSaved] = useState(false);
  const saveNotes = async () => {
    if (!detail) return;
    await doAction("notes", { admin_notes: adminNotes });
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  };

  const recordPayment = async () => {
    if (!detail) return;
    const pence = Math.round(Number(payAmount) * 100);
    await doAction("record_payment", { amount_pence: pence, method: payMethod });
  };

  const primary = detail ? nextAction(detail) : null;

  return (
    <>
      <div className="admin-toolbar">
        <div className="admin-filters">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="live">Live bookings</option>
            <option value="completed">Completed / cancelled</option>
            <option value="all">Everything</option>
          </select>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, name, phone…"
            onKeyDown={(e) => e.key === "Enter" && void loadList()}
          />
          <button type="button" className="admin-mini" onClick={() => void loadList()}>Search</button>
        </div>
        <button type="button" className="admin-submit" onClick={() => setLauncherOpen(true)}>+ New booking</button>
      </div>

      {notice && <p className="admin-ok">{notice}</p>}
      {listError && <p className="admin-error">{listError}</p>}
      {rows && rows.length === 0 && <p className="admin-empty">No bookings match.</p>}
      {rows && rows.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>When</th><th>Treatment</th><th>Client</th><th>Status</th><th>Payment</th><th>Balance</th></tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="admin-rowlink" onClick={() => openDrawer({ ...(b as unknown as Detail), created_at: "", client_notes: null, admin_notes: null, booking_items: [], payments: [] })}>
                <td>{longWhen.format(new Date(b.scheduled_at))}</td>
                <td>{b.services?.name ?? "—"}</td>
                <td>
                  {b.clients?.full_name ?? "—"}
                  <span className="admin-sub">{b.clients?.phone ?? ""} · {b.reference}</span>
                </td>
                <td><span className={`admin-pill ${b.status}`}>{b.status.replace(/_/g, " ")}</span></td>
                <td><span className={`admin-pill ${b.payment_status}`}>{b.payment_status.replace(/_/g, " ")}</span></td>
                <td>{money(b.balance_pence)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {launcherOpen && (
        <BookingLauncher
          onClose={() => { setLauncherOpen(false); void loadList(); }}
        />
      )}

      {detail && (
        <div className="admin-drawer-wrap" onClick={closeDrawer}>
          <div className="admin-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="admin-drawer-head">
              <div>
                <p className="admin-eyebrow">{detail.reference}</p>
                <h3>{detail.services?.name ?? "Treatment"}</h3>
                <p className="admin-sub">{longWhen.format(new Date(detail.scheduled_at))} · {detail.duration_minutes} min</p>
              </div>
              <button type="button" className="admin-mini" onClick={closeDrawer}>Close</button>
            </div>

            <div className="admin-tabs">
              {(["overview", "money", "history"] as const).map((t) => (
                <button key={t} type="button" className={`admin-tab${drawerTab === t ? " active" : ""}`} onClick={() => setDrawerTab(t)}>
                  {t === "overview" ? "Overview" : t === "money" ? "Money" : "History"}
                </button>
              ))}
            </div>

            {drawerTab === "overview" && (
              <div className="admin-drawer-body">
                {detail.clients && (
                  <div className="admin-contact">
                    <strong>{detail.clients.full_name}</strong>
                    <div className="admin-contact-links">
                      <a href={`tel:${detail.clients.phone}`}>{detail.clients.phone}</a>
                      <a href={waLink(detail.clients.phone, `Hi ${detail.clients.full_name.split(" ")[0]}, it's Zeekarh Cosmetics — about your appointment ${detail.reference} on ${longWhen.format(new Date(detail.scheduled_at))}.`)}>WhatsApp</a>
                      {detail.clients.email && <a href={`mailto:${detail.clients.email}`}>{detail.clients.email}</a>}
                    </div>
                  </div>
                )}

                <p className="admin-label">Client note (from the booking form)</p>
                <p className="admin-empty">{detail.client_notes || "—"}</p>

                <p className="admin-label">Internal notes (client never sees these)</p>
                <textarea
                  className="admin-textarea"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="e.g. paid deposit in cash, prefers evening slots…"
                />
                <button type="button" className="admin-mini" onClick={saveNotes} disabled={detailBusy}>
                  {noteSaved ? "Saved ✓" : "Save notes"}
                </button>

                <p className="admin-label">Move the appointment</p>
                {rescheduleOpen ? (
                  <div className="admin-inline-form">
                    <input type="datetime-local" value={rescheduleAt} onChange={(e) => setRescheduleAt(e.target.value)} />
                    <button
                      type="button"
                      className="admin-mini"
                      disabled={detailBusy || !rescheduleAt}
                      onClick={() =>
                        void doAction("reschedule", {
                          slot: new Date(rescheduleAt).toISOString(),
                        })
                      }
                    >
                      Move
                    </button>
                    <button type="button" className="admin-mini" onClick={() => setRescheduleOpen(false)}>Cancel</button>
                  </div>
                ) : (
                  <button type="button" className="admin-mini" onClick={() => { setRescheduleOpen(true); setRescheduleAt(detail.scheduled_at.slice(0, 16)); }}>
                    Reschedule
                  </button>
                )}
                <p className="admin-small">Owner moves skip the 24-hour cutoff — the diary still refuses double-bookings.</p>
              </div>
            )}

            {drawerTab === "money" && (
              <div className="admin-drawer-body">
                <dl className="admin-summary">
                  <div><dt>Treatment price</dt><dd>{money(detail.total_pence)}</dd></div>
                  <div><dt>Deposit expected</dt><dd>{money(detail.deposit_pence)}</dd></div>
                  <div><dt>Paid so far</dt><dd>{money(detail.amount_paid_pence)}</dd></div>
                  <div><dt>Balance due</dt><dd>{money(detail.balance_pence)}</dd></div>
                </dl>

                <p className="admin-label">Record a payment taken in person</p>
                <div className="admin-inline-form">
                  <input
                    inputMode="decimal"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder="£ amount"
                  />
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                    <option value="cash">Cash</option>
                    <option value="transfer">Bank transfer</option>
                    <option value="card">Card machine</option>
                  </select>
                  <button type="button" className="admin-mini" disabled={detailBusy || !Number(payAmount)} onClick={recordPayment}>
                    Record
                  </button>
                </div>
                <p className="admin-small">Enters the ledger instantly and updates the balance above.</p>
              </div>
            )}

            {drawerTab === "history" && (
              <div className="admin-drawer-body">
                {(detail.payments ?? []).length === 0 && <p className="admin-empty">No payments recorded yet.</p>}
                <table className="admin-table">
                  <tbody>
                    {(detail.payments ?? []).map((p) => (
                      <tr key={p.id}>
                        <td>{money(p.amount_pence)}</td>
                        <td>{p.status}</td>
                        <td><span className="admin-sub">{p.provider} · {p.provider_ref}</span></td>
                        <td>{new Date(p.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="admin-small">Refunds are issued from her Stripe dashboard; they appear here automatically.</p>
              </div>
            )}
            {actionError && <p className="admin-error">{actionError}</p>}

            {primary && detail.status !== "completed" && (
              <button
                type="button"
                className="admin-submit admin-drawer-primary"
                disabled={detailBusy}
                onClick={() => void doAction(primary.action)}
              >
                {detailBusy ? "Working…" : primary.label}
              </button>
            )}
            {["pending_payment", "confirmed"].includes(detail.status) && (
              <button type="button" className="admin-danger" disabled={detailBusy} onClick={() => void doAction("cancel")}>
                Cancel booking
              </button>
            )}
            {detail.status === "confirmed" && (
              <button type="button" className="admin-danger" disabled={detailBusy} onClick={() => void doAction("no_show")}>
                Mark no-show
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}