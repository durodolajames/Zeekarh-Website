import { NextResponse } from "next/server";
import { addDays, londonDayBounds } from "@/lib/admin";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * GET /api/admin/timeline?date=YYYY-MM-DD
 * Everything the day gantt needs: working window, bookings (with buffers),
 * blocked stretches and the timezone. Day boundaries are London time.
 *
 * GET /api/admin/timeline?week=YYYY-MM-DD
 * Booking counts for the three days either side of `week` — feeds the
 * calendar screen's week strip load bars. One ranged query, no per-day fetches.
 */
export async function GET(request: Request) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();

  const params = new URL(request.url).searchParams;
  const dateParam = params.get("date");
  const weekParam = params.get("week");

  if (weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam)) {
    const { start } = londonDayBounds(addDays(weekParam, -3));
    const { end } = londonDayBounds(addDays(weekParam, 4));
    const q = await supabase
      .from("bookings")
      .select("scheduled_at")
      .gte("scheduled_at", start)
      .lt("scheduled_at", end)
      .neq("status", "cancelled");
    if (q.error) return NextResponse.json({ error: q.error.message }, { status: 500 });
    const counts: Record<string, number> = {};
    for (let i = -3; i <= 3; i++) counts[addDays(weekParam, i)] = 0;
    for (const row of q.data ?? []) {
      const day = String(row.scheduled_at).slice(0, 10);
      // scheduled_at is an instant; bucket it by its London calendar day.
      const londonDay = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
      }).format(new Date(row.scheduled_at));
      if (day in counts) counts[day] += 1;
      else if (londonDay in counts) counts[londonDay] += 1;
    }
    return NextResponse.json({ week: weekParam, counts });
  }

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
