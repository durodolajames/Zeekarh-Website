import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/blocked — upcoming blocks, soonest first. */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { data, error } = await supabase
    .from("blocked_slots")
    .select("*")
    .order("block_date");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ blocks: data });
}

/**
 * POST /api/admin/blocked — close a day or a stretch of time.
 * Body: { block_date: "YYYY-MM-DD", start_time?, end_time?, repeat_weekly?, reason? }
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

  const blockDate = typeof body.block_date === "string" ? body.block_date : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(blockDate)) {
    return NextResponse.json({ error: "Pick a date." }, { status: 400 });
  }
  const startTime = typeof body.start_time === "string" && body.start_time ? body.start_time : null;
  const endTime = typeof body.end_time === "string" && body.end_time ? body.end_time : null;
  if ((startTime === null) !== (endTime === null)) {
    return NextResponse.json({ error: "Partial blocks need both a start and an end time." }, { status: 400 });
  }
  if (startTime && endTime && endTime <= startTime) {
    return NextResponse.json({ error: "The end time must be after the start time." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("blocked_slots")
    .insert({
      block_date: blockDate,
      start_time: startTime,
      end_time: endTime,
      repeat_weekly: body.repeat_weekly === true,
      reason: typeof body.reason === "string" && body.reason.trim() ? body.reason.trim().slice(0, 200) : null,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ block: data }, { status: 201 });
}

/** DELETE /api/admin/blocked?id=… — reopen the time. */
export async function DELETE(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  const { error } = await supabase.from("blocked_slots").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
