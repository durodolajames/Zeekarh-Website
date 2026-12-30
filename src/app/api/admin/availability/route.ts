import { NextResponse } from "next/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/availability — opening hours per weekday. */
export async function GET() {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { data, error } = await supabase
    .from("availability_rules")
    .select("*")
    .order("day_of_week");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rules: data });
}

/**
 * PUT /api/admin/availability — save the whole week at once.
 * Body: { rules: [{ day_of_week, open_time, close_time, is_active }] }
 */
export async function PUT(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  let body: { rules?: { day_of_week?: unknown; open_time?: unknown; close_time?: unknown; is_active?: unknown }[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const rules = body.rules;
  if (!Array.isArray(rules) || rules.length !== 7) {
    return NextResponse.json({ error: "Send all seven weekdays." }, { status: 400 });
  }
  for (const r of rules) {
    const dow = Number(r.day_of_week);
    const open = String(r.open_time ?? "");
    const close = String(r.close_time ?? "");
    if (!(Number.isInteger(dow) && dow >= 0 && dow <= 6)) {
      return NextResponse.json({ error: "Bad weekday." }, { status: 400 });
    }
    if (!/^\d{2}:\d{2}$/.test(open) || !/^\d{2}:\d{2}$/.test(close)) {
      return NextResponse.json({ error: "Times must be HH:MM." }, { status: 400 });
    }
    if (r.is_active !== false && close <= open) {
      return NextResponse.json(
        { error: `Closing time must be after opening time (day ${dow}).` },
        { status: 400 }
      );
    }
  }

  // Save active days, and deactivate the rest (keeps the week complete).
  for (const r of rules) {
    const active = r.is_active !== false;
    const { error } = await supabase.from("availability_rules").upsert(
      {
        day_of_week: Number(r.day_of_week),
        open_time: active ? String(r.open_time) : "09:00",
        close_time: active ? String(r.close_time) : "17:00",
        is_active: active,
      },
      { onConflict: "day_of_week" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
