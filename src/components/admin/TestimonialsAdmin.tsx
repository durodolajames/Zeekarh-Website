"use client";

import { useCallback, useEffect, useState } from "react";

type Testimonial = {
  id: string;
  client_name: string;
  city: string | null;
  quote: string;
  source: string | null;
  is_published: boolean;
  sort_order: number;
};

/** Testimonials editor — the homepage "Client love" section reads PUBLISHED rows. */
export function TestimonialsAdmin() {
  const [rows, setRows] = useState<Testimonial[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ client_name: "", city: "", quote: "", source: "" });
  const [newName, setNewName] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newQuote, setNewQuote] = useState("");
  const [newSource, setNewSource] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/testimonials");
    if (res.ok) setRows((await res.json()).testimonials);
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const patch = async (id: string, body: Record<string, unknown>, msg?: string) => {
    setError("");
    setBusy(true);
    const res = await fetch(`/api/admin/testimonials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't save.");
      return;
    }
    if (msg) {
      setNotice(msg);
      setTimeout(() => setNotice(""), 2500);
    }
    void load();
  };

  const remove = async (id: string) => {
    setError("");
    setBusy(true);
    const res = await fetch(`/api/admin/testimonials/${id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      setError("Couldn't delete.");
      return;
    }
    void load();
  };

  const add = async () => {
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/testimonials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: newName,
        city: newCity,
        quote: newQuote,
        source: newSource,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't add.");
      return;
    }
    setNewName("");
    setNewCity("");
    setNewQuote("");
    setNewSource("");
    void load();
  };

  const move = async (idx: number, dir: -1 | 1) => {
    if (!rows) return;
    const a = rows[idx];
    const b = rows[idx + dir];
    if (!a || !b) return;
    setBusy(true);
    await Promise.all([
      fetch(`/api/admin/testimonials/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: b.sort_order }),
      }),
      fetch(`/api/admin/testimonials/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: a.sort_order }),
      }),
    ]);
    setBusy(false);
    void load();
  };

  return (
    <div>
      {notice && <p className="admin-ok">{notice}</p>}
      {error && <p className="admin-error">{error}</p>}

      <div className="admin-block">
        <h2>Add a review</h2>
        <p className="admin-small">Only genuine reviews (e.g. from Google). New ones start as drafts — publish when ready.</p>
        <div className="admin-inline-form">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Client name" />
          <input value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="City (optional)" />
          <input value={newSource} onChange={(e) => setNewSource(e.target.value)} placeholder="Source, e.g. Google" />
        </div>
        <textarea
          className="admin-textarea"
          value={newQuote}
          onChange={(e) => setNewQuote(e.target.value)}
          rows={2}
          placeholder="The review text…"
        />
        <button type="button" className="admin-submit" onClick={add} disabled={busy || !newName || !newQuote}>
          Add review
        </button>
      </div>

      {rows && rows.length === 0 && <p className="admin-empty">No reviews yet — the homepage section stays hidden until one is published.</p>}
      {rows && rows.length > 0 && (
        <div className="admin-services-list">
          {rows.map((t, i) => (
            <div key={t.id} className={`admin-service-row${t.is_published ? "" : " admin-draft"}`}>
              <div className="admin-service-head">
                <span className="admin-service-name">
                  {t.client_name}
                  {t.city ? <span className="admin-sub"> · {t.city}</span> : null}
                </span>
                <span className="admin-service-actions">
                  <span className={`admin-pill ${t.is_published ? "confirmed" : "pending_payment"}`}>
                    {t.is_published ? "live" : "draft"}
                  </span>
                  <button type="button" className="admin-mini" disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="admin-mini" disabled={busy || i === rows.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button
                    type="button"
                    className="admin-mini"
                    disabled={busy}
                    onClick={() =>
                      patch(t.id, { is_published: !t.is_published }, t.is_published ? "Unpublished." : "Published on the site.")
                    }
                  >
                    {t.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    className="admin-mini"
                    onClick={() => {
                      setEditing(editing === t.id ? null : t.id);
                      setDraft({ client_name: t.client_name, city: t.city ?? "", quote: t.quote, source: t.source ?? "" });
                    }}
                  >
                    {editing === t.id ? "Close" : "Edit"}
                  </button>
                  <button type="button" className="admin-mini" disabled={busy} onClick={() => remove(t.id)}>Delete</button>
                </span>
              </div>
              {editing === t.id && (
                <div className="admin-service-edit">
                  <div className="admin-inline-form">
                    <input value={draft.client_name} onChange={(e) => setDraft({ ...draft, client_name: e.target.value })} placeholder="Name" />
                    <input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="City" />
                    <input value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} placeholder="Source" />
                  </div>
                  <textarea
                    className="admin-textarea"
                    value={draft.quote}
                    onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
                    rows={3}
                  />
                  <button
                    type="button"
                    className="admin-submit"
                    disabled={busy}
                    onClick={() => patch(t.id, draft, "Saved.")}
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
