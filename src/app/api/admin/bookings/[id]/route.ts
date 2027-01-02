import { NextResponse } from "next/server";
import { bookingCancelledEmail, bookingUpdatedEmail } from "@/lib/email";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

/** CAS lifecycle map — mirrors what the UI offers, enforced server-side. */
const TRANSITIONS: Record<string, string[]> = {
  confirm: ["pending_payment"],
  cancel: ["pending_payment", "confirmed"],
  no_show: ["confirmed", "in_progress"],
  start: ["confirmed"],
  complete: ["confirmed", "in_progress"],
};

type Detail = {
  id: string;
  reference: string;
  status: string;
  payment_status: string;
  scheduled_at: string;
  duration_minutes: number;
  total_pence: number;
  deposit_pence: number;
  amount_paid_pence: number;
  balance_pence: number;
  client_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  services: { slug: string; name: string } | null;
  clients: { id: string; full_name: string; phone: string; email: string | null } | null;
  booking_items: { id: string; name: string; price_pence: number; duration_minutes: number }[];
  payments: { id: string; provider: string; provider_ref: string; amount_pence: number; status: string; created_at: string }[];
};

const SELECT_ONE = `
  id, reference, status, payment_status, scheduled_at, duration_minutes,
  total_pence, deposit_pence, amount_paid_pence, balance_pence,
  client_notes, admin_notes, created_at,
  services ( slug, name ),
  clients ( id, full_name, phone, email ),
  booking_items ( id, name, price_pence, duration_minutes ),
  payments ( id, provider, provider_ref, amount_pence, status, created_at )`;

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;
  const { data, error } = await supabase
    .from("bookings")
    .select(SELECT_ONE)
    .eq("id", id)
    .maybeSingle<Detail>();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  return NextResponse.json({
    booking: {
      ...data,
      payments: [...(data.payments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    },
  });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const action = typeof body.action === "string" ? body.action : "";

  const load = async () => {
    const { data } = await supabase
      .from("bookings")
      .select(SELECT_ONE)
      .eq("id", id)
      .maybeSingle<Detail>();
    return data;
  };

  // ── Notes: editable at any status ──────────────────────────────────────────
  if (action === "notes") {
    const notes = typeof body.admin_notes === "string" ? body.admin_notes.slice(0, 2000) : "";
    const { error } = await supabase.from("bookings").update({ admin_notes: notes }).eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // ── Record payment taken in person (cash / bank transfer / card machine) ──
  if (action === "record_payment") {
    const amount = Math.round(Number(body.amount_pence));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      return NextResponse.json({ error: "Enter a valid amount." }, { status: 400 });
    }
    const method = ["cash", "transfer", "card"].includes(String(body.method)) ? String(body.method) : "cash";
    const booking = await load();
    if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    const providerRef = `desk-${booking.reference}-${Date.now().toString(36)}`;
    const { error } = await supabase.from("payments").insert({
      booking_id: booking.id,
      client_id: booking.clients?.id ?? null,
      provider: "manual",
      provider_ref: providerRef,
      amount_pence: amount,
      currency: "GBP",
      status: "success",
      webhook_verified: false, // manual entries count via provider='manual'
      raw_response: { method, recorded_by: "admin" },
      paid_at: new Date().toISOString(),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // ── Reschedule: owner override — engine-verified, no 24h cutoff ───────────
  if (action === "reschedule") {
    const slot = typeof body.slot === "string" ? new Date(body.slot) : null;
    if (!slot || Number.isNaN(slot.getTime()) || slot.getTime() < Date.now()) {
      return NextResponse.json({ error: "Pick a valid, upcoming time." }, { status: 400 });
    }
    const booking = await load();
    if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    if (!["pending_payment", "confirmed"].includes(booking.status)) {
      return NextResponse.json({ error: "This booking can no longer be moved." }, { status: 409 });
    }
    const slug = booking.services?.slug;
    if (!slug) return NextResponse.json({ error: "Booking has no treatment." }, { status: 409 });
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(slot);
    const { data: avail, error: availErr } = await supabase.rpc("available_slots", {
      p_service_slug: slug,
      p_from: day,
      p_days: 1,
      p_exclude_booking_id: booking.id,
    });
    if (availErr) return NextResponse.json({ error: "Could not verify availability." }, { status: 502 });
    const offered: string[] = ((avail as { slots: string[] }[] | null)?.[0]?.slots ?? []).map(
      (s) => new Date(s).toISOString()
    );
    if (!offered.includes(slot.toISOString())) {
      return NextResponse.json(
        { error: "That time is not available in the diary. Pick another slot.", code: "SLOT_TAKEN" },
        { status: 409 }
      );
    }
    const { error } = await supabase
      .from("bookings")
      .update({ scheduled_at: slot.toISOString() })
      .eq("id", booking.id)
      .in("status", ["pending_payment", "confirmed"]);
    if (error) {
      const code = error.code === "23P01" ? "SLOT_TAKEN" : "ERROR";
      const message =
        code === "SLOT_TAKEN" ? "Someone just took that slot." : error.message;
      return NextResponse.json({ error: message, code }, { status: code === "SLOT_TAKEN" ? 409 : 500 });
    }
    const clientEmail = booking.clients?.email ?? null;
    if (clientEmail) {
      void bookingUpdatedEmail({
        email: clientEmail,
        reference: booking.reference,
        title: booking.services?.name ?? "Treatment",
        when: slot.toISOString(),
        pricePence: booking.total_pence,
        depositPence: booking.deposit_pence,
        balancePence: booking.balance_pence,
      });
    }
    return NextResponse.json({ ok: true });
  }

  // ── Lifecycle transitions (compare-and-set on the old status) ─────────────
  const allowedFrom = TRANSITIONS[action];
  if (allowedFrom) {
    const booking = await load();
    if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    if (!allowedFrom.includes(booking.status)) {
      return NextResponse.json(
        { error: `Cannot ${action.replace("_", " ")} a ${booking.status.replace("_", " ")} booking.` },
        { status: 409 }
      );
    }
    const patch: Record<string, unknown> = { status: action === "confirm" ? "confirmed" : action };
    if (action === "cancel") patch.cancelled_at = new Date().toISOString();
    const { error } = await supabase
      .from("bookings")
      .update(patch)
      .eq("id", booking.id)
      .eq("status", booking.status); // CAS: a concurrent change wins, not us
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (action === "cancel" && booking.clients?.email) {
      void bookingCancelledEmail({
        email: booking.clients.email,
        reference: booking.reference,
        title: booking.services?.name ?? "Treatment",
        when: booking.scheduled_at,
        pricePence: booking.total_pence,
        depositPence: booking.deposit_pence,
        balancePence: booking.balance_pence,
      });
    }
    return NextResponse.json({ ok: true, status: patch.status });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
