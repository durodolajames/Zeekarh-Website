"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type Category = { id: string; slug: string; name: string; sort_order: number; count: number; active_count: number };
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
  image_url: string | null;
};

const money = (pence: number) => `£${(pence / 100).toFixed(pence % 100 ? 2 : 0)}`;
const PUBLIC_BASE = "https://www.zeekarhcosmetics.com";

type Drawer = { mode: "edit" | "new"; service: Service | null } | null;

/** Fresha-style service menu: category sidebar with counts, grouped cards,
 *  URL-routed edit drawer, add/duplicate/delete, manage-order modal. */
export function ServicesAdmin() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [services, setServices] = useState<Service[] | null>(null);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [cat, setCat] = useState(searchParams.get("cat") ?? "");
  const [showHidden, setShowHidden] = useState(searchParams.get("hidden") === "1");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ── Drawer + modals live in the URL so back/refresh behave ──
  const drawerId = searchParams.get("service");
  const drawerNew = searchParams.get("new") === "1";
  const [reorderOpen, setReorderOpen] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/services");
    if (res.ok) {
      const json = await res.json();
      setServices(json.services);
      setCategories(json.categories);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const patchParams = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    if (query.trim()) p.set("q", query.trim().slice(0, 60));
    if (cat) p.set("cat", cat);
    if (showHidden) p.set("hidden", "1");
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return p.toString();
  };

  const openDrawer = (id: string) => {
    router.replace(`/admin/services?${patchParams({ service: id })}`, { scroll: false });
  };
  const openNew = () => router.replace(`/admin/services?${patchParams({ new: "1" })}`, { scroll: false });
  const closeDrawer = () => {
    const qs = patchParams({});
    router.replace(qs ? `/admin/services?${qs}` : "/admin/services", { scroll: false });
    void load();
  };

  // ── Derived list ──
  const q = query.trim().toLowerCase();
  const matched = (services ?? []).filter(
    (s) => s.name.toLowerCase().includes(q) || (s.description ?? "").toLowerCase().includes(q)
  );
  const visible = matched.filter((s) => showHidden || s.is_active);
  const shownCats = cat ? (categories ?? []).filter((c) => c.id === cat) : categories ?? [];
  const byCat = useMemo(() => {
    const map = new Map<string, Service[]>();
    for (const s of visible) {
      const list = map.get(s.category_id) ?? [];
      list.push(s);
      map.set(s.category_id, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.sort_order - b.sort_order);
    return map;
  }, [visible]);
  const countIn = (id: string) => (services ?? []).filter((s) => s.category_id === id).length;

  // ── Service mutations ──
  async function toggleActive(s: Service) {
    setBusyId(s.id);
    try {
      const res = await fetch(`/api/admin/services/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !s.is_active }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setNotice({ ok: false, text: j.error ?? "Failed" });
      } else {
        void load();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function duplicate(s: Service) {
    setBusyId(s.id);
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${s.name} (copy)`,
          category_id: s.category_id,
          price_pence: s.price_pence,
          duration_minutes: s.duration_minutes,
          buffer_before_min: s.buffer_before_min,
          buffer_after_min: s.buffer_after_min,
          deposit_pence: s.deposit_pence,
          description: s.description,
          image_url: s.image_url,
          sort_order: s.sort_order,
          is_active: s.is_active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ ok: false, text: data.error ?? "Duplicate failed" });
        return;
      }
      void load();
      setNotice({ ok: true, text: "Copy created." });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(s: Service) {
    if (!window.confirm(`Delete "${s.name}"? Treatments with bookings cannot be deleted — pause those instead.`)) return;
    setBusyId(s.id);
    try {
      const res = await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice({ ok: false, text: data.error ?? "Delete failed" });
        return;
      }
      void load();
    } finally {
      setBusyId(null);
    }
  }

  async function copyLink(s: Service) {
    const link = `${PUBLIC_BASE}/services/${s.slug}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(s.id);
      setTimeout(() => setCopiedId((cur) => (cur === s.id ? null : cur)), 1500);
    } catch {
      setNotice({ ok: false, text: `Couldn't copy — the link is ${link}` });
    }
  }

  // ── Categories ──
  async function addCategory() {
    if (newCatName.trim().length < 2) return;
    const res = await fetch("/api/admin/service-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice({ ok: false, text: data.error ?? "Failed" });
      return;
    }
    setNewCatName("");
    setAddingCat(false);
    void load();
  }

  async function renameCategory(c: Category, name: string) {
    if (name.trim().length < 2) return;
    const res = await fetch("/api/admin/service-categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, name: name.trim() }),
    });
    if (!res.ok) {
      setNotice({ ok: false, text: "Rename failed" });
      return;
    }
    void load();
  }

  async function deleteCategory(c: Category) {
    if (!window.confirm(`Delete category "${c.name}"? Only empty categories can be deleted.`)) return;
    const res = await fetch(`/api/admin/service-categories?id=${c.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice({ ok: false, text: data.error ?? "Delete failed" });
      return;
    }
    if (cat === c.id) setCat("");
    void load();
  }

  // ── Manage order: move up/down within siblings ──
  async function moveCategory(c: Category, dir: -1 | 1) {
    if (!categories) return;
    const idx = categories.findIndex((x) => x.id === c.id);
    const other = categories[idx + dir];
    if (!other) return;
    await Promise.all([
      fetch("/api/admin/service-categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id, sort_order: other.sort_order }),
      }),
      fetch("/api/admin/service-categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: other.id, sort_order: c.sort_order }),
      }),
    ]);
    void load();
  }

  async function moveService(s: Service, dir: -1 | 1) {
    const siblings = byCat.get(s.category_id) ?? [];
    const idx = siblings.findIndex((x) => x.id === s.id);
    const other = siblings[idx + dir];
    if (!other) return;
    setBusyId(s.id);
    await Promise.all([
      fetch(`/api/admin/services/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: other.sort_order }),
      }),
      fetch(`/api/admin/services/${other.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: s.sort_order }),
      }),
    ]);
    setBusyId(null);
    void load();
  }

  const drawerService = drawerId ? (services ?? []).find((s) => s.id === drawerId) ?? null : null;
  const drawerOpen = drawerNew || (drawerId !== null && drawerService !== null);

  return (
    <div className="admin-svc">
      {notice && <p className={notice.ok ? "admin-ok" : "admin-error"}>{notice.text}</p>}

      <div className="admin-toolbar">
        <div className="admin-filters">
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search treatment name…" />
          <label className="admin-toggle">
            <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
            <span>Show paused</span>
          </label>
        </div>
        <button type="button" className="admin-submit" onClick={openNew}>+ New treatment</button>
      </div>

      <div className="admin-svc-layout">
        {/* ── Category sidebar ── */}
        <aside className="admin-svc-side">
          <button
            type="button"
            className={`admin-cat${cat === "" ? " active" : ""}`}
            onClick={() => setCat("")}
          >
            All categories <span className="admin-cat-count">{visible.length}</span>
          </button>
          {(categories ?? []).map((c) => (
            <div key={c.id} className={`admin-cat-wrap${cat === c.id ? " active" : ""}`}>
              <button
                type="button"
                className={`admin-cat${cat === c.id ? " active" : ""}`}
                onClick={() => setCat(cat === c.id ? "" : c.id)}
              >
                {c.name} <span className="admin-cat-count">{countIn(c.id)}</span>
              </button>
              <span className="admin-cat-actions">
                <button
                  type="button"
                  className="admin-mini"
                  title="Rename"
                  onClick={() => {
                    const name = window.prompt("Rename category", c.name);
                    if (name) void renameCategory(c, name);
                  }}
                >
                  ✎
                </button>
                <button type="button" className="admin-mini" title="Delete (empty only)" onClick={() => deleteCategory(c)}>🗑</button>
              </span>
            </div>
          ))}
          {addingCat && (
            <div className="admin-inline-form">
              <input
                autoFocus
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void addCategory();
                  if (e.key === "Escape") setAddingCat(false);
                }}
                placeholder="New category name"
              />
              <button type="button" className="admin-mini" onClick={addCategory}>Add</button>
            </div>
          )}
          <button type="button" className="admin-mini admin-svc-addcat" onClick={() => setAddingCat(true)}>
            + New category
          </button>
        </aside>

        {/* ── Grouped cards ── */}
        <div className="admin-svc-main">
          {shownCats.length === 0 && <p className="admin-empty">No categories yet — add one above.</p>}
          {shownCats.map((c) => {
            const list = byCat.get(c.id) ?? [];
            return (
              <div key={c.id} className="admin-svc-cat">
                <div className="admin-svc-cat-head">
                  <h2>{c.name}</h2>
                  <span className="admin-cat-actions">
                    <button type="button" className="admin-mini" title="Move category up" disabled={busyId !== null}
                      onClick={() => { const idx = (categories ?? []).findIndex((x) => x.id === c.id); if (idx > 0) void moveCategory(c, -1); }}>↑</button>
                    <button type="button" className="admin-mini" title="Move category down" disabled={busyId !== null}
                      onClick={() => { const idx = (categories ?? []).findIndex((x) => x.id === c.id); if (idx >= 0 && idx < (categories?.length ?? 0) - 1) void moveCategory(c, 1); }}>↓</button>
                  </span>
                </div>
                {list.length === 0 && <p className="admin-empty">Nothing here yet.</p>}
                {list.map((s, i) => (
                  <div key={s.id} className={`admin-svc-card${s.is_active ? "" : " paused"}`}>
                    <div className="admin-svc-card-main">
                      <strong>{s.name}</strong>
                      {s.description && <span className="admin-desc">{s.description}</span>}
                      <span className="admin-sub">
                        {money(s.price_pence)} · {s.duration_minutes} min · deposit {s.deposit_pence > 0 ? money(s.deposit_pence) : "rule"}
                        {s.buffer_before_min || s.buffer_after_min
                          ? ` · buffers ${s.buffer_before_min}/${s.buffer_after_min} min`
                          : ""}
                      </span>
                    </div>
                    <span className={`admin-pill ${s.is_active ? "confirmed" : "cancelled"}`}>
                      {s.is_active ? "bookable" : "paused"}
                    </span>
                    <span className="admin-svc-actions">
                      <button type="button" className="admin-mini" onClick={() => openDrawer(s.id)}>Edit</button>
                      <button type="button" className="admin-mini" disabled={busyId === s.id} onClick={() => duplicate(s)}>Duplicate</button>
                      <button type="button" className="admin-mini" onClick={() => copyLink(s)} title="Copy public link">
                        {copiedId === s.id ? "Copied ✓" : "Link"}
                      </button>
                      <button type="button" className="admin-mini" disabled={busyId !== null && busyId !== s.id}
                        onClick={() => moveService(s, -1)} title="Move up">↑</button>
                      <button type="button" className="admin-mini" disabled={busyId !== null && busyId !== s.id}
                        onClick={() => moveService(s, 1)} title="Move down">↓</button>
                      <label className="admin-toggle" title="Show/hide in the booking flow">
                        <input type="checkbox" checked={s.is_active} disabled={busyId === s.id} onChange={() => toggleActive(s)} />
                        <span>live</span>
                      </label>
                      <button type="button" className="admin-mini" disabled={busyId === s.id} onClick={() => remove(s)}>Delete</button>
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {drawerOpen && (
        <ServiceEditDrawer
          key={drawerNew ? "new" : drawerId}
          service={drawerService}
          onClose={closeDrawer}
          onSaved={() => { void load(); }}
        />
      )}
    </div>
  );
}

/** Edit/create drawer — the reference app's URL-routed drawer, fed from list state. */
function ServiceEditDrawer({
  service,
  onClose,
  onSaved,
}: {
  service: Service | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(service?.name ?? "");
  const [price, setPrice] = useState(String((service?.price_pence ?? 0) / 100));
  const [duration, setDuration] = useState(String(service?.duration_minutes ?? 60));
  const [deposit, setDeposit] = useState(String((service?.deposit_pence ?? 0) / 100));
  const [bufBefore, setBufBefore] = useState(String(service?.buffer_before_min ?? 0));
  const [bufAfter, setBufAfter] = useState(String(service?.buffer_after_min ?? 0));
  const [description, setDescription] = useState(service?.description ?? "");
  const [imageUrl, setImageUrl] = useState(service?.image_url ?? "");
  const [isActive, setIsActive] = useState(service?.is_active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [faqs, setFaqs] = useState<{ id: string; question: string; answer: string }[] | null>(null);
  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");
  const [editingFaq, setEditingFaq] = useState<string | null>(null);
  const [faqDraft, setFaqDraft] = useState({ question: "", answer: "" });

  // FAQs only exist for saved services — skip for brand-new ones.
  useEffect(() => {
    if (!service) return;
    void (async () => {
      const res = await fetch(`/api/admin/services/${service.id}/faqs`);
      if (res.ok) setFaqs((await res.json()).faqs);
    })();
  }, [service]);

  const save = async () => {
    setError("");
    setBusy(true);
    const payload = {
      name,
      price_pence: Math.round(Number(price || 0) * 100),
      duration_minutes: Number(duration || 0),
      deposit_pence: Math.round(Number(deposit || 0) * 100),
      buffer_before_min: Number(bufBefore || 0),
      buffer_after_min: Number(bufAfter || 0),
      description,
      image_url: imageUrl,
      is_active: isActive,
    };
    const res = service
      ? await fetch(`/api/admin/services/${service.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/admin/services", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error ?? "Couldn't save.");
      return;
    }
    onSaved();
    onClose();
  };

  // ── FAQs per treatment (public detail page shows these) ──
  const addFaq = async () => {
    if (!service || faqQ.trim().length < 4 || faqA.trim().length < 2) return;
    setBusy(true);
    const res = await fetch(`/api/admin/services/${service.id}/faqs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: faqQ, answer: faqA }),
    });
    setBusy(false);
    if (res.ok) {
      const json = await res.json();
      setFaqs((f) => [...(f ?? []), json.faq]);
      setFaqQ("");
      setFaqA("");
    }
  };

  const deleteFaq = async (faqId: string) => {
    setBusy(true);
    await fetch(`/api/admin/faqs/${faqId}`, { method: "DELETE" });
    setBusy(false);
    setFaqs((f) => (f ?? []).filter((x) => x.id !== faqId));
  };

  const saveFaq = async (faqId: string, question: string, answer: string) => {
    setBusy(true);
    const res = await fetch(`/api/admin/faqs/${faqId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, answer }),
    });
    setBusy(false);
    if (res.ok) {
      setFaqs((f) => (f ?? []).map((x) => (x.id === faqId ? { ...x, question, answer } : x)));
      setEditingFaq(null);
    }
  };

  return (
    <div className="admin-drawer-wrap" onClick={onClose}>
      <div className="admin-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="admin-drawer-head">
          <h3>{service ? `Edit — ${service.name}` : "New treatment"}</h3>
          <button type="button" className="admin-mini" onClick={onClose}>Close</button>
        </div>
        <div className="admin-drawer-body">
          <div className="admin-form">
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
            </div>
            <div className="admin-inline-form">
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
              <textarea className="admin-textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
            </label>
            <label className="bk-field"><span>Photo (path under /images/, e.g. /images/skinana.jpg)</span>
              <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="/images/" />
            </label>
            {imageUrl.trim() && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={imageUrl.trim()}
                alt="Treatment photo preview"
                style={{ width: 132, height: 88, objectFit: "cover", borderRadius: 10, border: "1px solid rgba(245,222,200,0.2)" }}
              />
            )}
            <label className="admin-toggle">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              <span>Bookable (visible in the booking flow)</span>
            </label>
          </div>
          {error && <p className="admin-error">{error}</p>}
          <button type="button" className="admin-submit" onClick={save} disabled={busy || !name}>
            {busy ? "Saving…" : service ? "Save changes" : "Create treatment"}
          </button>

          {service && (
            <div className="admin-block">
              <h2>FAQs for this treatment</h2>
              <p className="admin-small">Shown on the public treatment page under the description.</p>
              {faqs === null && <p className="admin-empty">Loading…</p>}
              {faqs !== null && faqs.length === 0 && <p className="admin-empty">No FAQs yet.</p>}
              {(faqs ?? []).map((f) => (
                <div key={f.id} className="admin-faq-item">
                  {editingFaq === f.id ? (
                    <>
                      <input
                        className="admin-select"
                        style={{ width: "100%", marginBottom: "0.4rem" }}
                        value={faqDraft.question}
                        onChange={(e) => setFaqDraft({ ...faqDraft, question: e.target.value })}
                      />
                      <textarea
                        className="admin-textarea"
                        value={faqDraft.answer}
                        onChange={(e) => setFaqDraft({ ...faqDraft, answer: e.target.value })}
                        rows={2}
                      />
                      <div className="admin-inline-form">
                        <button type="button" className="admin-mini" disabled={busy}
                          onClick={() => saveFaq(f.id, faqDraft.question, faqDraft.answer)}>Save</button>
                        <button type="button" className="admin-mini" onClick={() => setEditingFaq(null)}>Cancel</button>
                      </div>
                    </>
                  ) : (
                    <>
                      <strong style={{ fontSize: "0.78rem" }}>{f.question}</strong>
                      <p className="admin-sub">{f.answer}</p>
                      <div className="admin-inline-form">
                        <button type="button" className="admin-mini" onClick={() => { setEditingFaq(f.id); setFaqDraft({ question: f.question, answer: f.answer }); }}>Edit</button>
                        <button type="button" className="admin-mini" onClick={() => deleteFaq(f.id)}>Delete</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              <div className="admin-inline-form">
                <input
                  className="admin-select"
                  style={{ flex: 1, minWidth: 0 }}
                  value={faqQ}
                  onChange={(e) => setFaqQ(e.target.value)}
                  placeholder="New question"
                />
              </div>
              <textarea
                className="admin-textarea"
                value={faqA}
                onChange={(e) => setFaqA(e.target.value)}
                rows={2}
                placeholder="Answer"
              />
              <button type="button" className="admin-mini" disabled={busy || !faqQ || !faqA} onClick={addFaq}>
                Add FAQ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
