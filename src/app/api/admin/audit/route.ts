import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * GET /api/admin/audit — the append-only trail written by the DB triggers.
 * Filters: table, action, limit. Actor shows as the profile uuid (null = server).
 */
export async function GET(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  const params = new URL(request.url).searchParams;
  let query = supabase
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(Number(params.get("limit") ?? 100));

  const table = params.get("table");
  if (table) query = query.eq("table_name", table);
  const action = params.get("action");
  if (action) query = query.eq("action", action);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ entries: data });
}
