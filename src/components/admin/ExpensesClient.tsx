"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Expense = {
  id: string;
  spent_on: string;
  category: string;
  description: string | null;
  amount_pence: number;
  receipt_url: string | null;
};

const CATEGORIES = ["rent", "stock", "marketing", "utilities", "insurance", "equipment", "other"];
const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;
const londonMonth = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
};

export function ExpensesClient() {
  const [month, setMonth] = useState(londonMonth());
  const [rows, setRows] = useState<Expense[] | null>(null);
  const [total, setTotal] = useState(0);
  const [byCategory, setByCategory] = useState<Record<string, number>>({});
  const [spentOn, setSpentOn] = useState(londonMonth() + "-01");
  const [category, setCategory] = useState("stock");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    const res = await fetch(`/api/admin/expenses?month=${month}`);
    if (res.ok) {
      const json = await res.json();
      setRows(json.expenses);
      setTotal(json.total_pence);
      setByCategory(json.by_category ?? {});
    } else {
      setError((await res.json().catch(() => ({}))).error ?? "Couldn't load expenses.");
    }
  }, [month]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const add = async () => {
    setError("");
    setBusy(true);
    let receiptPath: string | null = null;
    if (receipt) {
      const client = createClient();
      const path = `expenses/${Date.now()}-${receipt.name.replace(/[^\w.-]/g, "_")}`;
      const { error: upErr } = await client.storage.from("receipts").upload(path, receipt, {
        contentType: receipt.type || "application/octet-stream",
      });
      if (upErr) {
        setBusy(false);
        setError(`Receipt upload failed: ${upErr.message}`);
        return;
      }
      receiptPath = path;
    }
    const res = await fetch("/api/admin/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        spent_on: spentOn,
        category,
        description,
        amount_pence: Math.round(Number(amount || 0) * 100),
        receipt_url: receiptPath,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't add the expense.");
      return;
    }
    setAmount("");
    setDescription("");
    setReceipt(null);
    void load();
  };

  const remove = async (id: string) => {
    setBusy(true);
    await fetch(`/api/admin/expenses/${id}`, { method: "DELETE" });
    setBusy(false);
    void load();
  };

  const viewReceipt = async (id: string) => {
    const res = await fetch(`/api/admin/expenses/${id}/receipt`);
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.url) window.open(json.url, "_blank");
    else setError(json.error ?? "No receipt on file.");
  };

  return (
    <div>
      <div className="admin-toolbar">
        <div className="admin-filters">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <span className="admin-day">Total: {money(total)}</span>
        </div>
      </div>

      {Object.keys(byCategory).length > 0 && (
        <div className="admin-stats">
          {Object.entries(byCategory).map(([cat, pence]) => (
            <div key={cat} className="admin-stat">
              <p className="admin-stat-num">{money(pence)}</p>
              <p className="admin-stat-label">{cat}</p>
            </div>
          ))}
        </div>
      )}

      <div className="admin-block">
        <h2>Add an expense</h2>
        <div className="admin-inline-form admin-block-form">
          <input type="date" value={spentOn} onChange={(e) => setSpentOn(e.target.value)} />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="£ amount" inputMode="decimal" />
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What was it for?" />
          <button type="button" className="admin-submit" onClick={add} disabled={busy || !amount}>
            Add
          </button>
        </div>
        <input
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => setReceipt(e.target.files?.[0] ?? null)}
          style={{ marginTop: "0.5rem", fontSize: "0.75rem" }}
        />
        {receipt && <p className="admin-small">Receipt attached: {receipt.name}</p>}
        {error && <p className="admin-error">{error}</p>}
      </div>

      {rows && rows.length === 0 && <p className="admin-empty">No expenses logged for this month.</p>}
      {rows && rows.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>{e.spent_on}</td>
                <td>{e.category}</td>
                <td>{e.description ?? "—"}</td>
                <td>{money(e.amount_pence)}</td>
                <td>
                  {e.receipt_url && (
                    <button type="button" className="admin-mini" onClick={() => void viewReceipt(e.id)}>
                      Receipt
                    </button>
                  )}
                  <button type="button" className="admin-mini" disabled={busy} onClick={() => remove(e.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
