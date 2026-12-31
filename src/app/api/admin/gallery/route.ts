import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/gallery — all gallery items (active + paused). */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { data, error } = await supabase
    .from("gallery_items")
    .select("*")
    .order("sort_order")
    .order("created_at");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ items: data });
}

/** POST /api/admin/gallery — { image_url, alt?, is_active? }. */
export async function POST(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const imageUrl = typeof body.image_url === "string" ? body.image_url.trim() : "";
  if (!/^(\/|https:\/\/)/.test(imageUrl)) {
    return NextResponse.json(
      { error: "Enter an image path starting with /images/… or a full https:// URL." },
      { status: 400 }
    );
  }

  const { data: maxRow } = await supabase
    .from("gallery_items")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { data, error } = await supabase
    .from("gallery_items")
    .insert({
      image_url: imageUrl.slice(0, 500),
      alt: typeof body.alt === "string" && body.alt.trim() ? body.alt.trim().slice(0, 200) : null,
      is_active: body.is_active !== false,
      sort_order: (maxRow?.sort_order ?? 0) + 1,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ item: data }, { status: 201 });
}
