import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/testimonials — all rows, published and drafts. */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .order("sort_order")
    .order("created_at");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ testimonials: data });
}

/** POST /api/admin/testimonials — add a review (starts as an unpublished draft). */
export async function POST(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const name = typeof body.client_name === "string" ? body.client_name.trim() : "";
  const quote = typeof body.quote === "string" ? body.quote.trim() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const source = typeof body.source === "string" ? body.source.trim() : "";
  if (name.length < 2) return NextResponse.json({ error: "Enter the reviewer's name." }, { status: 400 });
  if (quote.length < 10) return NextResponse.json({ error: "Enter the review text." }, { status: 400 });

  const { data: maxRow } = await supabase
    .from("testimonials")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { data, error } = await supabase
    .from("testimonials")
    .insert({
      client_name: name.slice(0, 120),
      city: city.slice(0, 120) || null,
      quote: quote.slice(0, 600),
      source: source.slice(0, 120) || null,
      is_published: false,
      sort_order: (maxRow?.sort_order ?? 0) + 1,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ testimonial: data }, { status: 201 });
}
