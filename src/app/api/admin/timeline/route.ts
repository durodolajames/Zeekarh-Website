import { NextResponse } from "next/server";
import { londonDayBounds } from "@/lib/admin";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * GET /api/admin/timeline?date=YYYY-MM-DD
 * Everything the day gantt needs: working window, bookings (with buffers),
 * blocked stretches and the timezone. Day boundaries are London time.
 */
export async function GET(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  const dateParam = new URL(request.url).searchParams.get("date");
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null;
  if (!date) return NextResponse.json({ error: "Send ?date=YYYY-MM-DD." }, { status: 400 });

  const { start, end } = londonDayBounds(date);
  const [bookingsQ, blocksQ, rulesQ] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        `id, reference, scheduled_at, duration_minutes, buffer_before_min, buffer_after_min,
         status, payment_status, total_pence, clients ( full_name, phone ), services ( name )`
      )
      .gte("scheduled_at", start)
      .lt("scheduled_at", end)
      .neq("status", "cancelled")
      .order("scheduled_at"),
    supabase.from("blocked_slots").select("*"),
    supabase.from("availability_rules").select("day_of_week, open_time, close_time, is_active").eq("is_active", true),
  ]);

  if (bookingsQ.error) return NextResponse.json({ error: bookingsQ.error.message }, { status: 500 });

  const dow = new Date(`${date}T12:00:00`).getDay();
  const rule = (rulesQ.data ?? []).find((r) => r.day_of_week === dow) ?? null;

  const relevant = (blocksQ.data ?? []).filter(
    (b: { repeat_weekly: boolean; block_date: string }) =>
      b.repeat_weekly ? new Date(`${b.block_date}T12:00:00`).getDay() === dow : b.block_date === date
  );

  return NextResponse.json({
    date,
    timezone: "Europe/London",
    working: rule ? { open: rule.open_time, close: rule.close_time } : null,
    bookings: bookingsQ.data ?? [],
    blocks: relevant,
  });
}
