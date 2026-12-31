import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** PATCH /api/admin/faqs/[id] — { question?, answer?, sort_order? }. */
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
  if (body.question !== undefined) {
    const q = String(body.question).trim();
    if (q.length < 4) return NextResponse.json({ error: "Enter the question." }, { status: 400 });
    patch.question = q.slice(0, 300);
  }
  if (body.answer !== undefined) {
    const a = String(body.answer).trim();
    if (a.length < 2) return NextResponse.json({ error: "Enter the answer." }, { status: 400 });
    patch.answer = a.slice(0, 1000);
  }
  if (body.sort_order !== undefined) {
    const n = Math.round(Number(body.sort_order));
    if (!Number.isFinite(n) || n < 0) return NextResponse.json({ error: "Bad order." }, { status: 400 });
    patch.sort_order = n;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { data, error } = await supabase.from("service_faqs").update(patch).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ faq: data });
}

/** DELETE /api/admin/faqs/[id]. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;
  const { error } = await supabase.from("service_faqs").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
