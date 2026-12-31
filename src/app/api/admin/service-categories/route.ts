import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/service-categories — categories with service counts. */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const [cats, svc] = await Promise.all([
    supabase.from("service_categories").select("*").order("sort_order"),
    supabase.from("services").select("id, category_id, is_active"),
  ]);
  if (cats.error) return NextResponse.json({ error: cats.error.message }, { status: 500 });
  const rows = (cats.data ?? []).map((c: { id: string }) => {
    const inCat = (svc.data ?? []).filter((s: { category_id: string }) => s.category_id === c.id);
    return { ...c, count: inCat.length, active_count: inCat.filter((s: { is_active: boolean }) => s.is_active).length };
  });
  return NextResponse.json({ categories: rows });
}

/** POST /api/admin/service-categories — { name }. */
export async function POST(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: { name?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2) return NextResponse.json({ error: "Enter a category name." }, { status: 400 });

  const { data: maxRow } = await supabase
    .from("service_categories")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { data, error } = await supabase
    .from("service_categories")
    .insert({
      name: name.slice(0, 80),
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `cat-${Date.now()}`,
      sort_order: (maxRow?.sort_order ?? 0) + 1,
    })
    .select("*")
    .single();
  if (error) {
    const msg = error.code === "23505" ? "That category slug is already in use." : error.message;
    return NextResponse.json({ error: msg }, { status: error.code === "23505" ? 409 : 500 });
  }
  return NextResponse.json({ category: data }, { status: 201 });
}

/** PATCH /api/admin/service-categories — { id, name?, sort_order? }. */
export async function PATCH(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: { id?: unknown; name?: unknown; sort_order?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (name.length < 2) return NextResponse.json({ error: "Enter a category name." }, { status: 400 });
    patch.name = name.slice(0, 80);
  }
  if (body.sort_order !== undefined) {
    const n = Math.round(Number(body.sort_order));
    if (!Number.isFinite(n) || n < 0) return NextResponse.json({ error: "Bad order." }, { status: 400 });
    patch.sort_order = n;
  }
  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const { data, error } = await supabase
    .from("service_categories")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ category: data });
}

/**
 * DELETE /api/admin/service-categories?id=…
 * Only allowed when the category is empty — the API rejects the rest anyway.
 */
export async function DELETE(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });

  const { count } = await supabase
    .from("services")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);
  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "This category still has treatments. Move them first." },
      { status: 409 }
    );
  }
  const { error } = await supabase.from("service_categories").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
