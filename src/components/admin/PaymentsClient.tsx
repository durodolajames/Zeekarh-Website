"use client";

import { useCallback, useEffect, useState } from "react";

type Payment = {
  id: string;
  provider: string;
  provider_ref: string;
  amount_pence: number;
  currency: string;
  status: string;
  webhook_verified: boolean;
  created_at: string;
  paid_at: string | null;
  raw_response: { method?: string } | null;
  bookings: { reference: string } | null;
  clients: { full_name: string } | null;
};

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

export function PaymentsClient() {
  const [rows, setRows] = useState<Payment[] | null>(null);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (query.trim()) p.set("q", query.trim());
    const res = await fetch(`/api/admin/payments?${p}`);
    if (res.ok) setRows((await res.json()).payments);
    else setError((await res.json().catch(() => ({}))).error ?? "Couldn't load payments.");
  }, [status, query]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const exportCsv = () => {
    if (!rows?.length) return;
    const head = "date,booking,client,provider,reference,amount,status,verified";
    const lines = rows.map((p) =>
      [
        p.created_at,
        p.bookings?.reference ?? "",
        p.clients?.full_name ?? "",
        p.provider,
        p.provider_ref,
        (p.amount_pence / 100).toFixed(2),
        p.status,
        p.webhook_verified ? "yes" : "no",
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(",")
    );
    const blob = new Blob([[head, ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `zeekarh-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div>
      <div className="admin-toolbar">
        <div className="admin-filters">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="success">Success</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference…"
            onKeyDown={(e) => e.key === "Enter" && void load()}
          />
          <button type="button" className="admin-mini" onClick={() => void load()}>Search</button>
        </div>
        <button type="button" className="admin-mini" onClick={exportCsv} disabled={!rows?.length}>
          Export CSV
        </button>
      </div>

      {error && <p className="admin-error">{error}</p>}
      {rows && rows.length === 0 && <p className="admin-empty">No payments match.</p>}
      {rows && rows.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Date</th><th>Booking</th><th>Client</th><th>Source</th><th>Amount</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>{new Date(p.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" })}</td>
                <td>{p.bookings?.reference ?? "—"}</td>
                <td>{p.clients?.full_name ?? "—"}</td>
                <td>
                  {p.provider}
                  {p.raw_response?.method ? ` · ${p.raw_response.method}` : ""}
                  {p.webhook_verified ? " ✓" : ""}
                </td>
                <td>{money(p.amount_pence)}</td>
                <td><span className={`admin-pill ${p.status}`}>{p.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows && rows.length > 0 && (
        <p className="admin-small">✓ = signature-verified (online payment or the webhook confirmed it). In-person entries show their method instead.</p>
      )}
    </div>
  );
}
