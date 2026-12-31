import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * PATCH /api/admin/expenses/[id] — correct an entry.
 * Body: { spent_on?, category?, description?, amount_pence?, receipt_url? }
 */
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (body.spent_on !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(body.spent_on))) {
      return NextResponse.json({ error: "Bad date." }, { status: 400 });
    }
    patch.spent_on = String(body.spent_on);
  }
  if (body.category !== undefined) patch.category = String(body.category);
  if (body.description !== undefined) patch.description = String(body.description).trim().slice(0, 300) || null;
  if (body.amount_pence !== undefined) {
    const n = Math.round(Number(body.amount_pence));
    if (!Number.isFinite(n) || n <= 0) return NextResponse.json({ error: "Enter a valid amount." }, { status: 400 });
    patch.amount_pence = n;
  }
  if (body.receipt_url !== undefined) patch.receipt_url = String(body.receipt_url) || null;
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await supabase.from("expenses").update(patch).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ expense: data });
}

/** DELETE /api/admin/expenses/[id] */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;
  const { error } = await supabase.from("expenses").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
