import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * GET /api/admin/payments — the full money ledger.
 * Filters: status, q (reference/booking reference), month (YYYY-MM), limit.
 * Includes the booking reference so rows are traceable to the diary.
 */
export async function GET(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  const params = new URL(request.url).searchParams;
  let query = supabase
    .from("payments")
    .select(
      `id, provider, provider_ref, amount_pence, currency, status, webhook_verified,
       created_at, paid_at, raw_response, bookings ( reference ), clients ( full_name )`
    )
    .order("created_at", { ascending: false })
    .limit(Number(params.get("limit") ?? 200));

  const status = params.get("status");
  if (status) query = query.eq("status", status);
  const month = params.get("month");
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    query = query.gte("created_at", `${month}-01T00:00:00+00:00`).lt("created_at", `${month}-31T23:59:59+00:00`);
  }
  const q = params.get("q")?.trim();
  if (q) query = query.or(`provider_ref.ilike.%${q}%,bookings.reference.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ payments: data });
}
