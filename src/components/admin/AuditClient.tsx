"use client";

import { useCallback, useEffect, useState } from "react";

type Entry = {
  id: string;
  actor: string | null;
  actor_role: string | null;
  table_name: string;
  row_id: string | null;
  action: string;
  changes: Record<string, unknown> | null;
  created_at: string;
};

const TABLES = ["bookings", "payments", "orders"];

export function AuditClient() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [table, setTable] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const p = new URLSearchParams({ limit: "100" });
    if (table) p.set("table", table);
    const res = await fetch(`/api/admin/audit?${p}`);
    if (res.ok) setEntries((await res.json()).entries);
    else setError((await res.json().catch(() => ({}))).error ?? "Couldn't load the audit log.");
  }, [table]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  return (
    <div>
      <div className="admin-toolbar">
        <div className="admin-filters">
          <select value={table} onChange={(e) => setTable(e.target.value)}>
            <option value="">All tables</option>
            {TABLES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <button type="button" className="admin-mini" onClick={() => void load()}>Refresh</button>
      </div>

      {error && <p className="admin-error">{error}</p>}
      {entries && entries.length === 0 && <p className="admin-empty">No entries yet — every booking, payment and order change lands here automatically.</p>}
      {entries && entries.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>When</th><th>Table</th><th>Action</th><th>Row</th><th>By</th><th></th></tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id}>
                <td>{new Date(e.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" })}</td>
                <td>{e.table_name}</td>
                <td><span className={`admin-pill ${e.action}`}>{e.action}</span></td>
                <td><span className="admin-sub">{(e.row_id ?? "").slice(0, 8)}…</span></td>
                <td><span className="admin-sub">{e.actor ? e.actor.slice(0, 8) + "…" : "system"}</span></td>
                <td>
                  <button type="button" className="admin-mini" onClick={() => setOpen(open === e.id ? null : e.id)}>
                    {open === e.id ? "Hide" : "View"}
                  </button>
                  {open === e.id && (
                    <pre className="admin-json">{JSON.stringify(e.changes, null, 2)}</pre>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="admin-small">Append-only — written by the database itself; nobody, including the owner, can edit or delete entries.</p>
    </div>
  );
}
