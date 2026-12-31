import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * PATCH /api/admin/gallery/[id]
 * Body: { image_url?, alt?, is_active?, sort_order? }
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
  if (body.image_url !== undefined) {
    const url = String(body.image_url).trim();
    if (!/^(\/|https:\/\/)/.test(url)) return NextResponse.json({ error: "Bad image path." }, { status: 400 });
    patch.image_url = url.slice(0, 500);
  }
  if (body.alt !== undefined) patch.alt = String(body.alt).trim().slice(0, 200) || null;
  if (body.is_active !== undefined) patch.is_active = Boolean(body.is_active);
  if (body.sort_order !== undefined) {
    const n = Math.round(Number(body.sort_order));
    if (!Number.isFinite(n) || n < 0) return NextResponse.json({ error: "Bad order." }, { status: 400 });
    patch.sort_order = n;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { data, error } = await supabase.from("gallery_items").update(patch).eq("id", id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data });
}

/** DELETE /api/admin/gallery/[id]. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;
  const { error } = await supabase.from("gallery_items").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
