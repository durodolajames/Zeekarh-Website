import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { bookingReminderEmail, checkinReviewEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * Daily cron (vercel.json → 06:00 UTC):
 *   1. Expire unpaid holds past their TTL (public availability already
 *      ignores stale holds; this clears the diary rows).
 *   2. Send the once-only 24-hour reminder for tomorrow's confirmed
 *      appointments.
 *
 * Guard: Authorization: Bearer CRON_SECRET (set in Vercel env). Configure in
 * vercel.json crons — Hobby runs crons once per day, which matches this job.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return NextResponse.json({ error: "CRON_SECRET not configured." }, { status: 503 });
  const auth = request.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const supabase = createServiceRoleClient();
  const now = new Date();

  // ── 1. Expire stale unpaid holds ──────────────────────────────────────────
  const { data: ttlRow } = await supabase
    .from("business_settings")
    .select("value")
    .eq("key", "pending_payment_ttl_minutes")
    .maybeSingle<{ value: number }>();
  const ttlMin = Number(ttlRow?.value ?? 30);
  const ttlCutoff = new Date(now.getTime() - ttlMin * 60_000).toISOString();

  const { data: stale, error: staleErr } = await supabase
    .from("bookings")
    .update({ status: "cancelled", cancelled_at: now.toISOString(), admin_notes: "auto-expired: unpaid hold" })
    .eq("status", "pending_payment")
    .lt("created_at", ttlCutoff)
    .neq("payment_status", "deposit_paid")
    .neq("payment_status", "paid_in_full")
    .select("reference");
  const expired = staleErr ? -1 : (stale ?? []).length;

  // ── 2. 24h reminders for tomorrow's confirmed appointments ────────────────
  const tomorrowStart = new Date(now.getTime() + 24 * 3_600_000);
  const tomorrowEnd = new Date(now.getTime() + 48 * 3_600_000);
  const { data: due, error: dueErr } = await supabase
    .from("bookings")
    .select(
      `id, reference, scheduled_at, balance_pence, reminder_sent_at,
       clients ( email ), services ( name )`
    )
    .eq("status", "confirmed")
    .is("reminder_sent_at", null)
    .gte("scheduled_at", tomorrowStart.toISOString())
    .lt("scheduled_at", tomorrowEnd.toISOString());
  if (dueErr) return NextResponse.json({ error: dueErr.message }, { status: 500 });

  let reminders = 0;
  for (const b of due ?? []) {
    const row = b as unknown as {
      clients: { email: string | null }[] | null;
      services: { name: string }[] | null;
      reference: string;
      scheduled_at: string;
      balance_pence: number;
      id: string;
    };
    const email = row.clients?.[0]?.email ?? null;
    if (!email) continue;
    const sent = await bookingReminderEmail({
      email,
      reference: row.reference,
      title: row.services?.[0]?.name ?? "Your treatment",
      when: row.scheduled_at,
      balancePence: row.balance_pence,
    });
    if (sent) {
      await supabase.from("bookings").update({ reminder_sent_at: now.toISOString() }).eq("id", row.id);
      reminders += 1;
    }
  }

  // ── 3. 14-day check-in + review request for completed treatments ─────────
  const reviewUrl = (await supabase
    .from("business_settings")
    .select("value")
    .eq("key", "google_review_url")
    .maybeSingle<{ value: string }>()
    .then((r) => (r.data?.value as string | undefined)?.trim())) ?? null;

  const windowStart = new Date(now.getTime() - 16 * 24 * 3_600_000).toISOString();
  const windowEnd = new Date(now.getTime() - 13 * 24 * 3_600_000).toISOString();
  const { data: checkins, error: checkinErr } = await supabase
    .from("bookings")
    .select(
      `id, reference, scheduled_at, balance_pence, checkin_sent_at,
       clients ( email ), services ( name )`
    )
    .eq("status", "completed")
    .is("checkin_sent_at", null)
    .gte("scheduled_at", windowStart)
    .lte("scheduled_at", windowEnd);
  if (checkinErr) return NextResponse.json({ error: checkinErr.message }, { status: 500 });

  let checkinsSent = 0;
  for (const b of checkins ?? []) {
    const row = b as unknown as {
      id: string;
      reference: string;
      scheduled_at: string;
      balance_pence: number;
      clients: { email: string | null }[] | null;
      services: { name: string }[] | null;
    };
    const email = row.clients?.[0]?.email ?? null;
    if (!email) continue;
    const sent = await checkinReviewEmail({
      email,
      reference: row.reference,
      title: row.services?.[0]?.name ?? "Your treatment",
      when: row.scheduled_at,
      balancePence: row.balance_pence,
      reviewUrl: reviewUrl,
    });
    if (sent) {
      await supabase.from("bookings").update({ checkin_sent_at: now.toISOString() }).eq("id", row.id);
      checkinsSent += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    expiredHolds: expired,
    remindersSent: reminders,
    checkinsSent,
  });
}
