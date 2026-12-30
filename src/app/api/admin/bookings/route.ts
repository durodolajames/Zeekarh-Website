import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * GET /api/admin/bookings
 * Filters: status (comma list), q (reference / client name / phone), from+to
 * (ISO range on scheduled_at), limit. Ordered soonest-first.
 */
export async function GET(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  const params = new URL(request.url).searchParams;
  let query = supabase
    .from("bookings")
    .select(
      `id, reference, scheduled_at, duration_minutes, status, payment_status,
       total_pence, deposit_pence, amount_paid_pence, balance_pence,
       services ( name ), clients ( full_name, phone )`
    )
    .neq("status", "cancelled")
    .order("scheduled_at")
    .limit(Number(params.get("limit") ?? 100));

  const status = params.get("status");
  if (status) query = query.in("status", status.split(","));
  const from = params.get("from");
  if (from) query = query.gte("scheduled_at", from);
  const to = params.get("to");
  if (to) query = query.lt("scheduled_at", to);

  const q = params.get("q")?.trim();
  if (q) {
    // Resolve client matches first (PostgREST filters on left-embedded
    // resources don't restrict top-level rows), then match those OR reference.
    const { data: clients } = await supabase
      .from("clients")
      .select("id")
      .or(`full_name.ilike.%${q}%,phone.ilike.%${q}%`)
      .is("deleted_at", null)
      .limit(50);
    const ids = (clients ?? []).map((c) => c.id);
    query = ids.length
      ? query.or(`reference.ilike.%${q}%,client_id.in.(${ids.join(",")})`)
      : query.ilike("reference", `%${q}%`);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ bookings: data });
}
