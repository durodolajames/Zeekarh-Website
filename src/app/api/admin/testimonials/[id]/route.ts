import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * PATCH /api/admin/testimonials/[id]
 * Body: { client_name?, city?, quote?, source?, is_published?, sort_order? }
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
  if (body.client_name !== undefined) {
    const name = String(body.client_name).trim();
    if (name.length < 2) return NextResponse.json({ error: "Enter the reviewer's name." }, { status: 400 });
    patch.client_name = name.slice(0, 120);
  }
  if (body.city !== undefined) patch.city = String(body.city).trim().slice(0, 120) || null;
  if (body.quote !== undefined) {
    const quote = String(body.quote).trim();
    if (quote.length < 10) return NextResponse.json({ error: "Enter the review text." }, { status: 400 });
    patch.quote = quote.slice(0, 600);
  }
  if (body.source !== undefined) patch.source = String(body.source).trim().slice(0, 120) || null;
  if (body.is_published !== undefined) patch.is_published = Boolean(body.is_published);
  if (body.sort_order !== undefined) {
    const n = Math.round(Number(body.sort_order));
    if (!Number.isFinite(n) || n < 0) return NextResponse.json({ error: "Bad sort order." }, { status: 400 });
    patch.sort_order = n;
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("testimonials")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ testimonial: data });
}

/** DELETE /api/admin/testimonials/[id] — remove a review entirely. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
