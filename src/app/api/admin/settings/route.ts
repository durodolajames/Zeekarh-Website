import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

const RULE_KEYS = [
  "deposit_mode",
  "deposit_percent",
  "deposit_flat_pence",
  "cancellation_cutoff_hours",
  "min_lead_hours",
  "pending_payment_ttl_minutes",
] as const;

const LIMITS: Record<string, { min: number; max: number }> = {
  deposit_percent: { min: 1, max: 100 },
  deposit_flat_pence: { min: 0, max: 100000 },
  cancellation_cutoff_hours: { min: 0, max: 168 },
  min_lead_hours: { min: 0, max: 168 },
  pending_payment_ttl_minutes: { min: 5, max: 240 },
};

/** GET /api/admin/settings — the owner-editable booking rules. */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { data, error } = await supabase
    .from("business_settings")
    .select("key, value")
    .in("key", RULE_KEYS);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const settings: Record<string, unknown> = {};
  for (const row of data ?? []) {
    settings[row.key] = typeof row.value === "string" ? row.value : row.value;
  }
  return NextResponse.json({ settings });
}

/**
 * PUT /api/admin/settings — { deposit_mode, deposit_percent,
 * cancellation_cutoff_hours, min_lead_hours, pending_payment_ttl_minutes }.
 * Whitelisted keys only; everything is validated server-side.
 */
export async function PUT(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const updates: { key: string; value: unknown }[] = [];

  const depositMode = body.deposit_mode;
  if (depositMode !== undefined) {
    if (depositMode !== "percent" && depositMode !== "flat") {
      return NextResponse.json({ error: "Deposit mode must be percent or flat." }, { status: 400 });
    }
    updates.push({ key: "deposit_mode", value: depositMode });
  }

  const numeric = (key: string) => {
    if (body[key] === undefined) return null;
    const n = Math.round(Number(body[key]));
    if (!Number.isFinite(n)) return { error: `${key.replace(/_/g, " ")} must be a number.` };
    const lim = LIMITS[key];
    if (lim && (n < lim.min || n > lim.max)) {
      return { error: `${key.replace(/_/g, " ")} must be between ${lim.min} and ${lim.max}.` };
    }
    updates.push({ key, value: n });
    return null;
  };
  for (const key of ["deposit_percent", "deposit_flat_pence", "cancellation_cutoff_hours", "min_lead_hours", "pending_payment_ttl_minutes"]) {
    const err = numeric(key);
    if (err) return NextResponse.json({ error: err.error }, { status: 400 });
  }

  for (const u of updates) {
    const { error } = await supabase
      .from("business_settings")
      .upsert({ key: u.key, value: u.value }, { onConflict: "key" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (updates.length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }
  return NextResponse.json({ ok: true, updated: updates.length });
}
