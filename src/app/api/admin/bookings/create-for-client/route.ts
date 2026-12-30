import { NextResponse } from "next/server";
import { normalizePhone, newReference } from "@/lib/booking";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * POST /api/admin/bookings/create-for-client — desk/walk-in booking: the owner
 * takes a booking by phone or in person. Find-or-create the client by phone,
 * confirm immediately (desk bookings skip the online lead-time rule), and
 * optionally record money taken on the spot.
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
  const phoneRaw = typeof body.phone === "string" ? body.phone.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug : "";
  const slot = typeof body.slot === "string" ? new Date(body.slot) : null;
  const payMode = ["later", "deposit", "full"].includes(String(body.payMode)) ? String(body.payMode) : "later";

  const phone = normalizePhone(phoneRaw);
  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: "Enter the client's name." }, { status: 400 });
  }
  if (!/^\+\d{8,15}$/.test(phone)) {
    return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
  }
  if (!slot || Number.isNaN(slot.getTime()) || slot.getTime() < Date.now() - 6 * 3_600_000) {
    return NextResponse.json({ error: "Pick a date and time (no more than 6 hours in the past)." }, { status: 400 });
  }

  const { data: svc } = await supabase
    .from("services")
    .select("id, slug, name, price_pence, deposit_pence, duration_minutes, buffer_before_min, buffer_after_min, is_active")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle<{
      id: string; slug: string; name: string; price_pence: number;
      deposit_pence: number; duration_minutes: number;
      buffer_before_min: number; buffer_after_min: number; is_active: boolean;
    }>();
  if (!svc) return NextResponse.json({ error: "Unknown treatment." }, { status: 400 });

  // Find-or-create the client by phone (resurrect soft-deleted matches).
  let clientId: string;
  const { data: existing } = await supabase
    .from("clients")
    .select("id, deleted_at")
    .eq("phone", phone)
    .maybeSingle<{ id: string; deleted_at: string | null }>();
  if (existing) {
    if (existing.deleted_at) {
      const { error } = await supabase
        .from("clients")
        .update({ deleted_at: null, full_name: name, email: email || null })
        .eq("id", existing.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
    clientId = existing.id;
  } else {
    const { data: created, error: cErr } = await supabase
      .from("clients")
      .insert({ full_name: name, phone, email: email || null })
      .select("id")
      .single<{ id: string }>();
    if (cErr || !created) return NextResponse.json({ error: cErr?.message ?? "Could not save the client." }, { status: 500 });
    clientId = created.id;
  }

  // Deposit rule from settings; service override wins.
  const { data: settings } = await supabase
    .from("business_settings")
    .select("key, value")
    .in("key", ["deposit_mode", "deposit_percent", "deposit_flat_pence"]);
  const setting = (k: string) => settings?.find((r) => r.key === k)?.value;
  const mode = (setting("deposit_mode") as string) ?? "percent";
  const pct = Number(setting("deposit_percent") ?? 50);
  const flat = Number(setting("deposit_flat_pence") ?? 2000);
  const depositPence =
    svc.deposit_pence > 0
      ? Math.min(svc.deposit_pence, svc.price_pence)
      : mode === "flat"
        ? Math.min(flat, svc.price_pence)
        : Math.min(Math.round((svc.price_pence * pct) / 100), svc.price_pence);

  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    const { data: booking, error } = await supabase
      .from("bookings")
      .insert({
        reference,
        client_id: clientId,
        service_id: svc.id,
        scheduled_at: slot.toISOString(),
        duration_minutes: svc.duration_minutes,
        buffer_before_min: svc.buffer_before_min,
        buffer_after_min: svc.buffer_after_min,
        status: "confirmed", // desk bookings are confirmed on the spot
        total_pence: svc.price_pence,
        deposit_pence: depositPence,
        channel: "admin",
      })
      .select("id, reference")
      .single<{ id: string; reference: string }>();
    if (error) {
      if (error.code === "23505") continue;
      if (error.code === "23P01") {
        return NextResponse.json(
          { error: "That time is already taken in the diary.", code: "SLOT_TAKEN" },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabase.from("booking_items").insert({
      booking_id: booking.id,
      service_id: svc.id,
      name: svc.name,
      price_pence: svc.price_pence,
      duration_minutes: svc.duration_minutes,
    });

    if (payMode !== "later") {
      const amount = payMode === "full" ? svc.price_pence : depositPence;
      if (amount > 0) {
        await supabase.from("payments").insert({
          booking_id: booking.id,
          client_id: clientId,
          provider: "manual",
          provider_ref: `desk-${booking.reference}-${Date.now().toString(36)}`,
          amount_pence: amount,
          currency: "GBP",
          status: "success",
          webhook_verified: false,
          raw_response: { method: String(body.method ?? "cash"), recorded_by: "admin" },
          paid_at: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({ ok: true, reference: booking.reference });
  }
  return NextResponse.json({ error: "Could not allocate a reference." }, { status: 500 });
}
