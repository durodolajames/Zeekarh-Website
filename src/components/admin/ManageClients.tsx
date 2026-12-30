"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Client = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  bookings: { count: number }[];
};

/** Client directory + duplicate merge (0006 merge_clients RPC). */
export function ManageClients() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Client[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // Merge flow: survivor chosen first, then the duplicate folded into it.
  const [survivor, setSurvivor] = useState<Client | null>(null);

  const supabase = createClient();

  const search = async () => {
    setError("");
    setMessage("");
    setBusy(true);
    const q = query.trim();
    const { data, error } = await supabase
      .from("clients")
      .select("id, full_name, phone, email, bookings ( count )")
      .is("deleted_at", null)
      .or(`full_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`)
      .order("full_name")
      .limit(20);
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setResults((data as Client[]) ?? []);
    if (survivor) setSurvivor((data as Client[] | null)?.find((c) => c.id === survivor.id) ?? null);
  };

  const merge = async (source: Client) => {
    if (!survivor) return;
    setError("");
    setBusy(true);
    const { error } = await supabase.rpc("merge_clients", {
      source_id: source.id,
      target_id: survivor.id,
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    setMessage(`${source.full_name} merged into ${survivor.full_name}.`);
    setSurvivor(null);
    await search();
  };

  return (
    <div className="admin-clients">
      <form
        className="admin-search"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, phone, or email…"
        />
        <button type="submit" disabled={busy || !query.trim()}>
          Search
        </button>
      </form>

      {message && <p className="admin-ok">{message}</p>}
      {error && <p className="admin-error">{error}</p>}
      {survivor && (
        <p className="admin-ok">
          Keeping <strong>{survivor.full_name}</strong> ({survivor.phone}) — now search and pick the
          duplicate to fold into it, or{" "}
          <button type="button" className="admin-linklike" onClick={() => setSurvivor(null)}>
            cancel
          </button>
          .
        </p>
      )}

      {results && results.length === 0 && <p className="admin-empty">No clients match.</p>}
      {results && results.length > 0 && (
        <table className="admin-table">
          <thead>
            <tr><th>Client</th><th>Phone</th><th>Email</th><th>Bookings</th><th></th></tr>
          </thead>
          <tbody>
            {results.map((c) => {
              const isSurvivor = survivor?.id === c.id;
              const isSource = survivor && survivor.id !== c.id;
              return (
                <tr key={c.id}>
                  <td>{c.full_name}</td>
                  <td>{c.phone}</td>
                  <td>{c.email ?? "—"}</td>
                  <td>{c.bookings?.[0]?.count ?? 0}</td>
                  <td>
                    {isSurvivor ? (
                      <span className="admin-pill confirmed">survivor</span>
                    ) : (
                      <button
                        type="button"
                        className="admin-mini"
                        disabled={busy}
                        onClick={() => (isSource ? merge(c) : setSurvivor(c))}
                      >
                        {isSource ? "Merge into survivor" : survivor ? "— pick duplicate" : "Merge…"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
