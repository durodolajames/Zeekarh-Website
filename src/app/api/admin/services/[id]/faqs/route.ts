import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/services/[id]/faqs — FAQs for one treatment. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;
  const { data, error } = await supabase
    .from("service_faqs")
    .select("*")
    .eq("service_id", id)
    .order("sort_order")
    .order("created_at");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ faqs: data });
}

/** POST /api/admin/services/[id]/faqs — { question, answer }. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  if (question.length < 4) return NextResponse.json({ error: "Enter the question." }, { status: 400 });
  if (answer.length < 2) return NextResponse.json({ error: "Enter the answer." }, { status: 400 });

  const { data: maxRow } = await supabase
    .from("service_faqs")
    .select("sort_order")
    .eq("service_id", id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>();

  const { data, error } = await supabase
    .from("service_faqs")
    .insert({
      service_id: id,
      question: question.slice(0, 300),
      answer: answer.slice(0, 1000),
      sort_order: (maxRow?.sort_order ?? 0) + 1,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ faq: data }, { status: 201 });
}
