import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

const CATEGORIES = ["rent", "stock", "marketing", "utilities", "insurance", "equipment", "other"];

/** GET /api/admin/expenses?month=YYYY-MM — month view with per-category totals. */
export async function GET(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  const month = new URL(request.url).searchParams.get("month");
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return NextResponse.json({ error: "Send ?month=YYYY-MM." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .gte("spent_on", `${month}-01`)
    .lte("spent_on", `${month}-31`)
    .order("spent_on", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = data ?? [];
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const e of rows) {
    total += e.amount_pence;
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount_pence;
  }
  return NextResponse.json({ expenses: rows, total_pence: total, by_category: byCategory });
}

/**
 * POST /api/admin/expenses
 * Body: { spent_on: "YYYY-MM-DD", category, description?, amount_pence, receipt_url? }
 */
export async function POST(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const spentOn = typeof body.spent_on === "string" ? body.spent_on : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn)) {
    return NextResponse.json({ error: "Pick a date." }, { status: 400 });
  }
  const category = CATEGORIES.includes(String(body.category)) ? String(body.category) : "other";
  const amount = Math.round(Number(body.amount_pence));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_00) {
    return NextResponse.json({ error: "Enter a valid amount." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      spent_on: spentOn,
      category,
      description: typeof body.description === "string" && body.description.trim() ? body.description.trim().slice(0, 300) : null,
      amount_pence: amount,
      receipt_url: typeof body.receipt_url === "string" && body.receipt_url ? body.receipt_url : null,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expense: data }, { status: 201 });
}
