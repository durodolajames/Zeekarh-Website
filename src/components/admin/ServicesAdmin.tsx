"use client";

import { useCallback, useEffect, useState } from "react";

type Category = { id: string; slug: string; name: string; sort_order: number };
type Service = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category_id: string;
  price_pence: number;
  deposit_pence: number;
  duration_minutes: number;
  buffer_before_min: number;
  buffer_after_min: number;
  is_active: boolean;
  sort_order: number;
};

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;

/** Service menu editor — edits the live booking catalogue. */
export function ServicesAdmin() {
  const [services, setServices] = useState<Service[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Service | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // create form
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newDuration, setNewDuration] = useState("60");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/services");
    if (res.ok) {
      const json = await res.json();
      setServices(json.services);
      setCategories(json.categories);
      if (!newCat && json.categories?.length) setNewCat(json.categories[0].slug);
    }
  }, [newCat]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const save = async (service: Service, patch: Record<string, unknown>) => {
    setError("");
    setBusy(true);
    const res = await fetch(`/api/admin/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't save.");
      return;
    }
    setMessage(`Saved — ${service.name}.`);
    setTimeout(() => setMessage(""), 2500);
    void load();
  };

  const create = async () => {
    setError("");
    setBusy(true);
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        categorySlug: newCat,
        price_pence: Math.round(Number(newPrice || 0) * 100),
        duration_minutes: Number(newDuration || 60),
      }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(json.error ?? "Couldn't create.");
      return;
    }
    setNewName("");
    setNewPrice("");
    setMessage(`Created — ${json.service?.name ?? "treatment"}. It's instantly bookable.`);
    setTimeout(() => setMessage(""), 3000);
    void load();
  };

  const toggleActive = async (s: Service) => {
    setBusy(true);
    await fetch(`/api/admin/services/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !s.is_active }),
    });
    setBusy(false);
    void load();
  };

  return (
    <div>
      {message && <p className="admin-ok">{message}</p>}
      {error && <p className="admin-error">{error}</p>}

      <div className="admin-block">
        <h2>Add a treatment</h2>
        <div className="admin-inline-form">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Name" />
          <select value={newCat} onChange={(e) => setNewCat(e.target.value)}>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <input value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="Price £" inputMode="numeric" />
          <input value={newDuration} onChange={(e) => setNewDuration(e.target.value)} placeholder="Minutes" inputMode="numeric" />
          <button type="button" className="admin-submit" onClick={create} disabled={busy || !newName || !newPrice}>
            Add
          </button>
        </div>
        <p className="admin-small">New treatments are instantly bookable on the site. Photos and long descriptions: send the image/text and it gets wired in.</p>
      </div>

      {services && (
        <div className="admin-block">
          <h2>Menu ({services.length})</h2>
          <p className="admin-small">Click a treatment to edit its price, duration, deposit, buffers and description. Pause one with the toggle — paused treatments vanish from the booking flow without touching history.</p>
          <div className="admin-services-list">
            {services.map((s) => (
              <ServiceRow
                key={s.id}
                service={s}
                busy={busy}
                onSave={save}
                onToggle={toggleActive}
                categories={categories}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ServiceRow({
  service: s,
  busy,
  onSave,
  onToggle,
}: {
  service: Service;
  busy: boolean;
  onSave: (service: Service, patch: Record<string, unknown>) => void;
  onToggle: (s: Service) => void;
  categories: Category[];
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(s.name);
  const [price, setPrice] = useState(String(s.price_pence / 100));
  const [duration, setDuration] = useState(String(s.duration_minutes));
  const [deposit, setDeposit] = useState(String(s.deposit_pence / 100));
  const [bufBefore, setBufBefore] = useState(String(s.buffer_before_min));
  const [bufAfter, setBufAfter] = useState(String(s.buffer_after_min));
  const [desc, setDesc] = useState(s.description ?? "");

  const save = () =>
    onSave(s, {
      name,
      price_pence: Math.round(Number(price || 0) * 100),
      duration_minutes: Number(duration || 0),
      deposit_pence: Math.round(Number(deposit || 0) * 100),
      buffer_before_min: Number(bufBefore || 0),
      buffer_after_min: Number(bufAfter || 0),
      description: desc,
    });

  return (
    <div className="admin-service-row">
      <div className="admin-service-head">
        <span className="admin-service-name">{s.name}</span>
        <span className="admin-sub">{money(s.price_pence)} · {s.duration_minutes} min · deposit {s.deposit_pence > 0 ? money(s.deposit_pence) : "rule"}</span>
        <span className="admin-service-actions">
          <label className="admin-toggle">
            <input type="checkbox" checked={s.is_active} disabled={busy} onChange={() => onToggle(s)} />
            <span>{s.is_active ? "bookable" : "paused"}</span>
          </label>
          <button type="button" className="admin-mini" onClick={() => setOpen(!open)}>
            {open ? "Close" : "Edit"}
          </button>
        </span>
      </div>
      {open && (
        <div className="admin-service-edit">
          <label className="bk-field"><span>Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="admin-inline-form">
            <label className="bk-field"><span>Price (£)</span>
              <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" />
            </label>
            <label className="bk-field"><span>Duration (min)</span>
              <input value={duration} onChange={(e) => setDuration(e.target.value)} inputMode="numeric" />
            </label>
            <label className="bk-field"><span>Deposit override (£, 0 = rule)</span>
              <input value={deposit} onChange={(e) => setDeposit(e.target.value)} inputMode="decimal" />
            </label>
          </div>
          <div className="admin-inline-form">
            <label className="bk-field"><span>Buffer before (min)</span>
              <input value={bufBefore} onChange={(e) => setBufBefore(e.target.value)} inputMode="numeric" />
            </label>
            <label className="bk-field"><span>Buffer after (min)</span>
              <input value={bufAfter} onChange={(e) => setBufAfter(e.target.value)} inputMode="numeric" />
            </label>
          </div>
          <label className="bk-field"><span>Description</span>
            <textarea className="admin-textarea" value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} />
          </label>
          <button type="button" className="admin-submit" onClick={save} disabled={busy}>Save changes</button>
        </div>
      )}
    </div>
  );
}
