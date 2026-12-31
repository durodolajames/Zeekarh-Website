import { LogoutButton } from "@/components/admin/AccountControls";
import { adminLondonDay, addDays, requireOwner } from "@/lib/admin";

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  const { supabase, ownerName } = await requireOwner();

  const today = adminLondonDay(new Date());
  const monthStart = `${today.slice(0, 7)}-01`;
  const sixMonthsAgoStart = addDays(monthStart, -183).slice(0, 8) + monthStart.slice(8);

  const [paymentsQ, heldQ, doneQ, topQ, expensesQ] = await Promise.all([
    supabase
      .from("payments")
      .select("amount_pence, created_at")
      .eq("status", "success")
      .gte("created_at", sixMonthsAgoStart)
      .order("created_at"),
    supabase
      .from("bookings")
      .select("amount_paid_pence, scheduled_at")
      .in("status", ["pending_payment", "confirmed", "in_progress"])
      .gt("amount_paid_pence", 0)
      .gte("scheduled_at", today),
    supabase
      .from("bookings")
      .select("total_pence, services ( name )")
      .eq("status", "completed")
      .gte("scheduled_at", monthStart),
    supabase.from("booking_items").select("name, price_pence, bookings ( status, scheduled_at )"),
    supabase
      .from("expenses")
      .select("category, amount_pence")
      .gte("spent_on", monthStart),
  ]);

  // Revenue by month (last 6 months, success payments only)
  const byMonth: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    byMonth[adminLondonDay(d).slice(0, 7)] = 0;
  }
  for (const p of paymentsQ.data ?? []) {
    const key = adminLondonDay(new Date(p.created_at)).slice(0, 7);
    if (key in byMonth) byMonth[key] += p.amount_pence;
  }
  const monthRows = Object.entries(byMonth);
  const maxMonth = Math.max(...monthRows.map(([, v]) => v), 1);

  const collectedThisMonth = monthRows[monthRows.length - 1]?.[1] ?? 0;

  // Deposits held: money collected for appointments that haven't happened yet
  const depositsHeld = (heldQ.data ?? []).reduce((s, b) => s + b.amount_paid_pence, 0);

  // Work done this month
  const done = (doneQ.data ?? []) as { total_pence: number; services: { name: string }[] | null }[];
  const doneValue = done.reduce((s, b) => s + b.total_pence, 0);

  // Top treatments this month (from completed bookings)
  const topMap: Record<string, number> = {};
  for (const b of done) {
    const name = b.services?.[0]?.name ?? "Treatment";
    topMap[name] = (topMap[name] ?? 0) + 1;
  }
  const top = Object.entries(topMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Expenses this month by category
  const expMap: Record<string, number> = {};
  let expensesTotal = 0;
  for (const e of expensesQ.data ?? []) {
    expMap[e.category] = (expMap[e.category] ?? 0) + e.amount_pence;
    expensesTotal += e.amount_pence;
  }

  return (
    <>
      <div className="admin-head">
        <h1>Reports — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>

      <div className="admin-stats">
        <div className="admin-stat">
          <p className="admin-stat-num">{money(collectedThisMonth)}</p>
          <p className="admin-stat-label">collected this month</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat-num">{money(depositsHeld)}</p>
          <p className="admin-stat-label">deposits held for future appointments</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat-num">{done.length}</p>
          <p className="admin-stat-label">treatments completed this month</p>
        </div>
        <div className="admin-stat">
          <p className="admin-stat-num">{money(doneValue)}</p>
          <p className="admin-stat-label">work done this month (value)</p>
        </div>
      </div>

      <section className="admin-block">
        <h2>Revenue by month (last 6)</h2>
        <div className="admin-revenue">
          {monthRows.map(([m, v]) => (
            <div key={m} className="admin-revenue-row">
              <span className="admin-revenue-month">{m}</span>
              <div className="admin-revenue-bar-wrap">
                <div className="admin-revenue-bar" style={{ width: `${Math.round((v / maxMonth) * 100)}%` }} />
              </div>
              <span className="admin-revenue-val">{money(v)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-block">
        <h2>Expenses this month — {money(expensesTotal)}</h2>
        {Object.keys(expMap).length === 0 ? (
          <p className="admin-empty">No expenses logged this month.</p>
        ) : (
          <table className="admin-table">
            <tbody>
              {Object.entries(expMap).sort((a, b) => b[1] - a[1]).map(([cat, v]) => (
                <tr key={cat}>
                  <td>{cat}</td>
                  <td style={{ textAlign: "right" }}>{money(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="admin-block">
        <h2>Top treatments this month</h2>
        {top.length === 0 ? (
          <p className="admin-empty">No completed treatments yet this month.</p>
        ) : (
          <table className="admin-table">
            <tbody>
              {top.map(([name, n]) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td style={{ textAlign: "right" }}>{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
