"use client";

import { useCallback, useEffect, useState } from "react";

type Item = {
  id: string;
  image_url: string;
  alt: string | null;
  is_active: boolean;
  sort_order: number;
};

/**
 * Homepage collage editor — the four photo slots on the homepage read
 * ACTIVE gallery items in order; the built-in collage shows while fewer
 * than four are active.
 */
export function GalleryAdmin() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/gallery");
    if (res.ok) setItems((await res.json()).items);
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const patch = async (id: string, body: Record<string, unknown>, msg?: string) => {
    setError("");
    setBusy(true);
    const res = await fetch(`/api/admin/gallery/${id}`, {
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
    setBusy(true);
    await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" });
    setBusy(false);
    void load();
  };

  const add = async () => {
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image_url: url, alt }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't add.");
      return;
    }
    setUrl("");
    setAlt("");
    void load();
  };

  const move = async (idx: number, dir: -1 | 1) => {
    if (!items) return;
    const a = items[idx];
    const b = items[idx + dir];
    if (!a || !b) return;
    setBusy(true);
    await Promise.all([
      fetch(`/api/admin/gallery/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: b.sort_order }),
      }),
      fetch(`/api/admin/gallery/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: a.sort_order }),
      }),
    ]);
    setBusy(false);
    void load();
  };

  const activeCount = (items ?? []).filter((i) => i.is_active).length;

  return (
    <div>
      {notice && <p className="admin-ok">{notice}</p>}
      {error && <p className="admin-error">{error}</p>}
      <p className="admin-small">
        The homepage collage uses the first four <strong>active</strong> photos in this order —
        while fewer than four are active, the built-in collage shows instead.
      </p>

      <div className="admin-block">
        <h2>Add a photo</h2>
        <div className="admin-inline-form admin-block-form">
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/images/photo.jpg" />
          <input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Description (optional)" />
          <button type="button" className="admin-submit" onClick={add} disabled={busy || !url.trim()}>
            Add
          </button>
        </div>
      </div>

      {items && items.length === 0 && <p className="admin-empty">No photos yet.</p>}
      {items && items.length > 0 && (
        <div>
          {items.map((it, i) => (
            <div key={it.id} className={`admin-gal-item${it.is_active ? "" : " admin-draft"}`}>
              <div className="admin-gal-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image_url} alt="" />
                <div className="admin-gal-info">
                  <span className="admin-gal-url">{it.image_url}</span>
                  <span className="admin-sub">{it.is_active ? "active — used on the homepage" : "hidden"}</span>
                </div>
                <span className={`admin-pill ${it.is_active ? "confirmed" : "cancelled"}`}>
                  {it.is_active ? "live" : "hidden"}
                </span>
                <span className="admin-service-actions">
                  <button type="button" className="admin-mini" disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="admin-mini" disabled={busy || i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button
                    type="button"
                    className="admin-mini"
                    disabled={busy}
                    onClick={() => patch(it.id, { is_active: !it.is_active }, it.is_active ? "Hidden." : "Active.")}
                  >
                    {it.is_active ? "Hide" : "Show"}
                  </button>
                  <button type="button" className="admin-mini" disabled={busy} onClick={() => remove(it.id)}>Delete</button>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
      {items && (
        <p className="admin-small">{activeCount} active — the homepage needs 4. Photos live in /public/images on the site files.</p>
      )}
    </div>
  );
}
