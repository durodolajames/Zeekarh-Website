import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * PATCH /api/admin/services/[id] — edit any combination of editable fields.
 * Body: { name?, description?, image_url?, price_pence?, duration_minutes?, deposit_pence?,
 *         buffer_before_min?, buffer_after_min?, is_active?, sort_order? }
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
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 2) return NextResponse.json({ error: "Enter a treatment name." }, { status: 400 });
    patch.name = name;
  }
  if (body.category_id !== undefined) {
    const catId = String(body.category_id);
    const { data: cat } = await supabase
      .from("service_categories")
      .select("id")
      .eq("id", catId)
      .maybeSingle();
    if (!cat) return NextResponse.json({ error: "Unknown category." }, { status: 400 });
    patch.category_id = catId;
  }
  if (body.description !== undefined) {
    patch.description = String(body.description).trim() || null;
  }
  if (body.image_url !== undefined) {
    const url = String(body.image_url).trim();
    if (url && !url.startsWith("/") && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "Photo must be a path under /images/ or an http(s) URL." },
        { status: 400 },
      );
    }
    patch.image_url = url || null;
  }
  for (const key of ["price_pence", "duration_minutes", "deposit_pence", "buffer_before_min", "buffer_after_min", "sort_order"]) {
    if (body[key] !== undefined) {
      const n = Math.round(Number(body[key]));
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json({ error: `${key.replace(/_/g, " ")} must be a number.` }, { status: 400 });
      }
      patch[key] = n;
    }
  }
  if (body.is_active !== undefined) patch.is_active = Boolean(body.is_active);
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("services")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ service: data });
}

/**
 * DELETE /api/admin/services/[id] — only for treatments with no bookings.
 * Anything with history: pause it (is_active=false) instead, so the diary
 * keeps its past.
 */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;

  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("service_id", id);
  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "This treatment has bookings. Pause it instead of deleting." },
      { status: 409 }
    );
  }
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
