import Link from "next/link";
import { LogoutButton } from "@/components/admin/AccountControls";
import { adminLondonDay, addDays, londonDayBounds, requireOwner } from "@/lib/admin";

const time = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Europe/London",
});
const day = new Intl.DateTimeFormat("en-GB", {
  weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London",
});
const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

type Row = {
  id: string;
  reference: string;
  scheduled_at: string;
  status: string;
  payment_status: string;
  total_pence: number;
  deposit_pence: number;
  amount_paid_pence: number;
  balance_pence: number;
  services: { name: string } | null;
  clients: { full_name: string; phone: string } | null;
};

const select = `
  id, reference, scheduled_at, status, payment_status,
  total_pence, deposit_pence, amount_paid_pence, balance_pence,
  services ( name ), clients ( full_name, phone )`;

export default async function AdminPage() {
  const { supabase, ownerName } = await requireOwner();

  const today = adminLondonDay(new Date());
  const { start: todayStart, end: todayEnd } = londonDayBounds(today);
  const horizonEnd = londonDayBounds(addDays(today, 8)).start;
  const monthStart = `${today.slice(0, 7)}-01`;

  const [todayQ, upcomingQ, paymentsQ] = await Promise.all([
    supabase
      .from("bookings")
      .select(select)
      .gte("scheduled_at", todayStart)
      .lt("scheduled_at", todayEnd)
      .neq("status", "cancelled")
      .order("scheduled_at"),
    supabase
      .from("bookings")
      .select(select)
      .gte("scheduled_at", todayEnd)
      .lt("scheduled_at", horizonEnd)
      .neq("status", "cancelled")
      .order("scheduled_at"),
    supabase
      .from("payments")
      .select("amount_pence")
      .eq("status", "success")
      .eq("webhook_verified", true)
      .gte("created_at", `${monthStart}T00:00:00+00:00`),
  ]);

  const todayList = (todayQ.data ?? []) as unknown as Row[];
  const upcomingList = (upcomingQ.data ?? []) as unknown as Row[];
  const collectedThisMonth = (paymentsQ.data ?? []).reduce((s, p) => s + p.amount_pence, 0);
  const depositsToCollect = [...todayList, ...upcomingList]
    .filter((b) => b.status === "confirmed")
    .reduce((s, b) => s + Math.max(b.deposit_pence - b.amount_paid_pence, 0) + b.balance_pence, 0);

  const renderList = (rows: Row[], emptyText: string) =>
    rows.length === 0 ? (
      <p className="admin-empty">{emptyText}</p>
    ) : (
      <table className="admin-table">
        <thead>
          <tr>
            <th>When</th><th>Treatment</th><th>Client</th><th>Status</th><th>Payment</th><th>Balance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id} className="admin-rowlink">
              <td>
                <a href={`/admin/bookings?open=${b.id}`} className="admin-rowlink-a">
                  {time.format(new Date(b.scheduled_at))}
                </a>
              </td>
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
    );

  return (
    <>
      <div className="admin-head">
        <h1>Good day, {ownerName.split(" ")[0]}.</h1>
        <div className="admin-head-actions">
          <Link href="/admin/calendar" className="admin-mini">
            Open calendar
          </Link>
          <LogoutButton />
        </div>
      </div>

      <div className="admin-stats">
        <div className="admin-stat">
          <p className="admin-stat-num">{todayList.length}</p>
          <p className="admin-stat-label">appointments today</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat-num">{upcomingList.length}</p>
          <p className="admin-stat-label">in the next 7 days</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat-num">{money(depositsToCollect)}</p>
          <p className="admin-stat-label">to collect at appointments</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat-num">{money(collectedThisMonth)}</p>
          <p className="admin-stat-label">collected this month</p>
        </div>
      </div>

      <section className="admin-block">
        <h2>Today — {day.format(new Date())}</h2>
        {renderList(todayList, "Nothing in the diary today.")}
      </section>

      <section className="admin-block">
        <h2>Next 7 days</h2>
        {renderList(upcomingList, "No upcoming bookings yet.")}
      </section>
    </>
  );
}
