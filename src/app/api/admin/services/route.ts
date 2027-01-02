import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/services — full catalogue with categories. */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const [svc, cats] = await Promise.all([
    supabase.from("services").select("*").order("sort_order"),
    supabase.from("service_categories").select("id, slug, name, sort_order").order("sort_order"),
  ]);
  if (svc.error) return NextResponse.json({ error: svc.error.message }, { status: 500 });
  return NextResponse.json({ services: svc.data, categories: cats.data ?? [] });
}

/**
 * POST /api/admin/services — create a treatment.
 * Body: { slug?, name, categorySlug | category_id, price_pence, duration_minutes,
 *         description?, image_url?, deposit_pence? }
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const categorySlug = typeof body.categorySlug === "string" ? body.categorySlug : "";
  const price = Math.round(Number(body.price_pence));
  const duration = Math.round(Number(body.duration_minutes));
  if (name.length < 2) return NextResponse.json({ error: "Enter a treatment name." }, { status: 400 });
  if (!Number.isFinite(price) || price < 0) return NextResponse.json({ error: "Enter a valid price." }, { status: 400 });
  if (!Number.isFinite(duration) || duration < 5) return NextResponse.json({ error: "Duration must be at least 5 minutes." }, { status: 400 });

  const slug =
    typeof body.slug === "string" && body.slug.trim()
      ? body.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-")
      : name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // Accept either the category's slug or its id (the drawer + duplicate send the id).
  let catId: string | null = null;
  if (typeof body.category_id === "string" && body.category_id) {
    const { data: cat } = await supabase
      .from("service_categories")
      .select("id")
      .eq("id", body.category_id)
      .maybeSingle<{ id: string }>();
    catId = cat?.id ?? null;
  } else if (categorySlug) {
    const { data: cat } = await supabase
      .from("service_categories")
      .select("id")
      .eq("slug", categorySlug)
      .maybeSingle<{ id: string }>();
    catId = cat?.id ?? null;
  }
  if (!catId) return NextResponse.json({ error: "Pick a category." }, { status: 400 });

  const { data: maxRow } = await supabase
    .from("services")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { data, error } = await supabase
    .from("services")
    .insert({
      slug,
      name,
      category_id: catId,
      description: typeof body.description === "string" ? body.description.trim() || null : null,
      image_url: typeof body.image_url === "string" ? body.image_url.trim() || null : null,
      price_pence: price,
      duration_minutes: duration,
      deposit_pence: Math.max(0, Math.round(Number(body.deposit_pence) || 0)),
      buffer_before_min: Math.max(0, Math.round(Number(body.buffer_before_min) || 0)),
      buffer_after_min: Math.max(0, Math.round(Number(body.buffer_after_min) || 0)),
      sort_order: Math.max(0, Math.round(Number(body.sort_order) || (maxRow?.sort_order ?? 0) + 1)),
      is_active: body.is_active !== false,
    })
    .select("*")
    .single();
  if (error) {
    const msg = error.code === "23505" ? "That slug is already in use." : error.message;
    return NextResponse.json({ error: msg }, { status: error.code === "23505" ? 409 : 500 });
  }
  return NextResponse.json({ service: data }, { status: 201 });
}
