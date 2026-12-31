import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

const EDITABLE = new Set([
  "name",
  "description",
  "price_pence",
  "duration_minutes",
  "deposit_pence",
  "buffer_before_min",
  "buffer_after_min",
  "is_active",
  "sort_order",
]);

/**
 * PATCH /api/admin/services/[id] — edit any combination of editable fields.
 * Body: { name?, description?, price_pence?, duration_minutes?, deposit_pence?,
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
  if (body.description !== undefined) {
    patch.description = String(body.description).trim() || null;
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
