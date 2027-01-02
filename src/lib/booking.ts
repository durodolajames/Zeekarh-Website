/**
 * Server-side booking logic (Phase 2). Runs only in route handlers via the
 * service-role client — never import from client components.
 *
 * The database remains the final arbiter: the exclusion constraint and
 * assert_not_blocked trigger reject any booking that races past these checks.
 */
import { randomBytes } from "node:crypto";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { stripeClient } from "@/lib/stripe";
import { bookingHeldEmail, bookingUpdatedEmail, bookingCancelledEmail } from "@/lib/email";

export type DayAvailability = { date: string; slots: string[] };

export const BOOKING_HORIZON_DAYS = 14;

/** YYYY-MM-DD of an instant in the business timezone. */
export function londonDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(d);
}

/**
 * Normalise a phone number to E.164-ish so find-or-create by phone actually
 * deduplicates ("+44 7911 123456", "07911 123456" and "+447911123456" are one
 * client). UK-first: a leading 0 is read as a UK national number.
 * The database enforces the same rule on every write path via the
 * clients_normalize_contact trigger (0005_clients_integrity.sql) — this
 * pre-normalisation exists to validate early and mirror the rule exactly.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("0")) return `+44${digits.slice(1)}`;
  return `+${digits}`;
}

type SlotRow = { booking_day: string; slots: string[] };

/** 14 days of bookable slots for a treatment; null when the slug is unknown. */
export async function getAvailability(serviceSlug: string): Promise<DayAvailability[] | null> {
  // No static catalogue gate here — the availability engine itself is the
  // source of truth, so services the owner adds in the admin (which are not
  // in the static file) book without a code change.
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.rpc("available_slots", {
    p_service_slug: serviceSlug,
    p_from: londonDay(new Date()),
    p_days: BOOKING_HORIZON_DAYS,
  });
  if (error) throw new Error(`available_slots rpc failed: ${error.message}`);

  return (data as SlotRow[] | null ?? []).map((row) => ({
    date: row.booking_day,
    slots: (row.slots ?? []).map((s) => new Date(s).toISOString()),
  }));
}

export type BookingInput = {
  serviceSlug: string;
  slot: Date;
  name: string;
  phone: string;
  email: string;
  notes?: string;
};

/** Collision-resistant public booking reference, e.g. ZK-7F3A9B. */
export function newReference(): string {
  return `ZK-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export type BookingResult =
  | {
      ok: true;
      reference: string;
      title: string;
      when: string;
      pricePence: number;
      depositPence: number;
      holdMinutes: number;
      /** Stripe Checkout URL when Stripe is configured; null = hold without payment yet. */
      checkoutUrl: string | null;
    }
  | { ok: false; code: "SERVICE_UNAVAILABLE" | "SLOT_INVALID" | "SLOT_TAKEN" | "ERROR"; message: string };

type DbService = {
  id: string;
  name: string;
  price_pence: number;
  deposit_pence: number;
  duration_minutes: number;
  buffer_before_min: number;
  buffer_after_min: number;
  is_active: boolean;
};

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  const supabase = createServiceRoleClient();

  // The services table decides what is bookable (active + priced); the static
  // file is display-only fallback and must not gate admin-added services.
  const { data: dbSvc, error: svcErr } = await supabase
    .from("services")
    .select(
      "id, name, price_pence, deposit_pence, duration_minutes, buffer_before_min, buffer_after_min, is_active"
    )
    .eq("slug", input.serviceSlug)
    .single<DbService>();
  if (svcErr || !dbSvc || !dbSvc.is_active || dbSvc.price_pence <= 0) {
    return { ok: false, code: "SERVICE_UNAVAILABLE", message: "This treatment cannot be booked online yet." };
  }

  // The slot must be one the engine currently offers for that London day —
  // never trust a slot the client invented.
  const day = londonDay(input.slot);
  const { data: avail, error: availErr } = await supabase.rpc("available_slots", {
    p_service_slug: input.serviceSlug,
    p_from: day,
    p_days: 1,
  });
  if (availErr) {
    return { ok: false, code: "ERROR", message: "Could not verify availability." };
  }
  const offered: string[] = ((avail as SlotRow[] | null)?.[0]?.slots ?? []).map(
    (s) => new Date(s).toISOString()
  );
  if (!offered.includes(input.slot.toISOString())) {
    return { ok: false, code: "SLOT_INVALID", message: "That time is no longer available. Please pick another slot." };
  }

  // Find-or-create the client by phone (phone is the guest identity).
  let clientId: string;
  const { data: existing } = await supabase
    .from("clients")
    .select("id")
    .eq("phone", input.phone)
    .is("deleted_at", null)
    .maybeSingle();
  if (existing) {
    clientId = existing.id;
  } else {
    const { data: created, error: clientErr } = await supabase
      .from("clients")
      .insert({ full_name: input.name, phone: input.phone, email: input.email })
      .select("id")
      .single<{ id: string }>();
    if (clientErr || !created) {
      return { ok: false, code: "ERROR", message: "Could not save your details." };
    }
    clientId = created.id;
  }

  // Deposit rule from settings; a per-service flat override wins.
  const { data: settings } = await supabase
    .from("business_settings")
    .select("key, value")
    .in("key", [
      "deposit_mode",
      "deposit_percent",
      "deposit_flat_pence",
      "pending_payment_ttl_minutes",
      "currency",
    ]);
  const setting = (k: string) => settings?.find((r) => r.key === k)?.value;
  const mode = (setting("deposit_mode") as string) ?? "percent";
  const pct = Number(setting("deposit_percent") ?? 50);
  const flat = Number(setting("deposit_flat_pence") ?? 2000);
  const ttlMin = Number(setting("pending_payment_ttl_minutes") ?? 30);
  const depositPence =
    dbSvc.deposit_pence > 0
      ? Math.min(dbSvc.deposit_pence, dbSvc.price_pence)
      : mode === "flat"
        ? Math.min(flat, dbSvc.price_pence)
        : Math.min(Math.round((dbSvc.price_pence * pct) / 100), dbSvc.price_pence);

  const occStart = new Date(input.slot.getTime() - dbSvc.buffer_before_min * 60_000).toISOString();
  const occEnd = new Date(
    input.slot.getTime() + (dbSvc.duration_minutes + dbSvc.buffer_after_min) * 60_000
  ).toISOString();

  // Release unpaid holds past their TTL that overlap this slot — the exclusion
  // constraint would otherwise refuse the new booking.
  await supabase
    .from("bookings")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      admin_notes: "auto-cancelled: unpaid hold expired",
    })
    .eq("status", "pending_payment")
    .lt("created_at", new Date(Date.now() - ttlMin * 60_000).toISOString())
    .lt("occupied_from", occEnd)
    .gt("occupied_until", occStart);

  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    const { data: booking, error } = await supabase
      .from("bookings")
      .insert({
        reference,
        client_id: clientId,
        service_id: dbSvc.id,
        scheduled_at: input.slot.toISOString(),
        duration_minutes: dbSvc.duration_minutes,
        buffer_before_min: dbSvc.buffer_before_min,
        buffer_after_min: dbSvc.buffer_after_min,
        status: "pending_payment",
        total_pence: dbSvc.price_pence,
        deposit_pence: depositPence,
        channel: "online",
        client_notes: input.notes?.trim() ? input.notes.trim() : null,
        policies_agreed_at: new Date().toISOString(),
      })
      .select("id, reference")
      .single<{ id: string; reference: string }>();

    if (error) {
      if (error.code === "23505") continue; // reference collision — roll a new one
      if (error.code === "23P01") {
        return { ok: false, code: "SLOT_TAKEN", message: "Someone just took that slot. Please pick another." };
      }
      return { ok: false, code: "ERROR", message: error.message };
    }

    // Snapshot of the treatment at booking time (catalogue edits never
    // rewrite history).
    await supabase.from("booking_items").insert({
      booking_id: booking.id,
      service_id: dbSvc.id,
      name: dbSvc.name,
      price_pence: dbSvc.price_pence,
      duration_minutes: dbSvc.duration_minutes,
    });

    // Deposit payment via Stripe Checkout when configured. Never configured →
    // the hold stands alone and self-expires (pre-keys mode). A Checkout
    // failure must never lose the booking: the hold remains, the owner can
    // take payment manually.
    let checkoutUrl: string | null = null;
    const stripe = stripeClient();
    if (stripe) {
      try {
        const origin = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          customer_email: input.email,
          line_items: [
            {
              price_data: {
                currency: String(setting("currency") ?? "GBP").toLowerCase(),
                unit_amount: depositPence,
                product_data: {
                  name: `${dbSvc.name} — deposit`,
                  description: `Booking ${booking.reference} · balance due at your appointment`,
                },
              },
              quantity: 1,
            },
          ],
          metadata: { booking_id: booking.id, reference: booking.reference },
          success_url: `${origin}/book/confirmed?ref=${booking.reference}`,
          cancel_url: `${origin}/book?cancelled=${booking.reference}`,
        });
        checkoutUrl = session.url;
      } catch {
        checkoutUrl = null;
      }
    }

    // Confirmation email, best-effort (Resend 403s for unverified domains are
    // caught inside the mailer).
    await bookingHeldEmail({
      email: input.email,
      reference: booking.reference,
      title: dbSvc.name,
      when: input.slot.toISOString(),
      pricePence: dbSvc.price_pence,
      depositPence,
      balancePence: dbSvc.price_pence - depositPence,
      checkoutUrl,
    });

    return {
      ok: true,
      reference: booking.reference,
      title: dbSvc.name,
      when: input.slot.toISOString(),
      pricePence: dbSvc.price_pence,
      depositPence,
      holdMinutes: ttlMin,
      checkoutUrl,
    };
  }
  return { ok: false, code: "ERROR", message: "Could not allocate a booking reference." };
}

// ── Self-service management (reference + phone = credentials) ────────────────

export type ManagedBooking = {
  reference: string;
  title: string;
  slug: string;
  when: string;
  status: string;
  paymentStatus: string;
  pricePence: number;
  depositPence: number;
  balancePence: number;
  canModify: boolean;
  cutoffHours: number;
};

type BookingRow = {
  id: string;
  reference: string;
  status: string;
  payment_status: string;
  scheduled_at: string;
  total_pence: number;
  deposit_pence: number;
  balance_pence: number;
  services: { slug: string; name: string } | null;
  clients: { phone: string; email: string | null; full_name: string } | null;
};

async function loadBooking(
  supabase: ReturnType<typeof createServiceRoleClient>,
  reference: string,
  phone: string
): Promise<BookingRow | null> {
  const { data } = await supabase
    .from("bookings")
    .select(
      `id, reference, status, payment_status, scheduled_at,
       total_pence, deposit_pence, balance_pence,
       services ( slug, name ),
       clients ( phone, email, full_name )`
    )
    .eq("reference", reference.trim().toUpperCase())
    .maybeSingle<BookingRow>();
  if (!data || !data.clients) return null;
  if (normalizePhone(data.clients.phone) !== phone) return null; // wrong phone → "not found"
  return data;
}

const cutoffHours = async (supabase: ReturnType<typeof createServiceRoleClient>) => {
  const { data } = await supabase
    .from("business_settings")
    .select("value")
    .eq("key", "cancellation_cutoff_hours")
    .maybeSingle<{ value: number }>();
  return Number(data?.value ?? 24);
};

const modifiable = (row: BookingRow, cutoffH: number) =>
  ["pending_payment", "confirmed"].includes(row.status) &&
  new Date(row.scheduled_at).getTime() > Date.now() + cutoffH * 3_600_000;

export async function lookupBooking(reference: string, phone: string): Promise<ManagedBooking | null> {
  const supabase = createServiceRoleClient();
  const row = await loadBooking(supabase, reference, phone);
  if (!row) return null;
  const cutoffH = await cutoffHours(supabase);
  return {
    reference: row.reference,
    title: row.services?.name ?? "Treatment",
    slug: row.services?.slug ?? "",
    when: new Date(row.scheduled_at).toISOString(),
    status: row.status,
    paymentStatus: row.payment_status,
    pricePence: row.total_pence,
    depositPence: row.deposit_pence,
    balancePence: row.balance_pence,
    canModify: modifiable(row, cutoffH),
    cutoffHours: cutoffH,
  };
}

export type ChangeResult =
  | { ok: true; message: string }
  | { ok: false; code: "NOT_FOUND" | "TOO_LATE" | "SLOT_TAKEN" | "SLOT_INVALID" | "ERROR"; message: string };

export async function cancelBooking(reference: string, phone: string): Promise<ChangeResult> {
  const supabase = createServiceRoleClient();
  const row = await loadBooking(supabase, reference, phone);
  if (!row) return { ok: false, code: "NOT_FOUND", message: "No booking matches that reference and phone number." };
  const cutoffH = await cutoffHours(supabase);
  if (!modifiable(row, cutoffH)) {
    return {
      ok: false,
      code: "TOO_LATE",
      message: `This appointment is within ${cutoffH} hours — changes need a phone call or WhatsApp. The deposit still stands.`,
    };
  }
  const { error } = await supabase
    .from("bookings")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
    .eq("id", row.id)
    .in("status", ["pending_payment", "confirmed"]);
  if (error) return { ok: false, code: "ERROR", message: error.message };
  void bookingCancelledEmail({
    email: row.clients?.email ?? "",
    reference: row.reference,
    title: row.services?.name ?? "Treatment",
    when: row.scheduled_at,
    balancePence: row.balance_pence,
  });
  return { ok: true, message: "Booking cancelled. The slot is back in the diary." };
}

export async function rescheduleBooking(
  reference: string,
  phone: string,
  newSlot: Date
): Promise<ChangeResult> {
  const supabase = createServiceRoleClient();
  const row = await loadBooking(supabase, reference, phone);
  if (!row || !row.services) {
    return { ok: false, code: "NOT_FOUND", message: "No booking matches that reference and phone number." };
  }
  const cutoffH = await cutoffHours(supabase);
  if (!modifiable(row, cutoffH)) {
    return {
      ok: false,
      code: "TOO_LATE",
      message: `This appointment is within ${cutoffH} hours — changes need a phone call or WhatsApp.`,
    };
  }

  // The engine must offer the new slot, ignoring this booking's own hold so
  // moving within the same evening is possible.
  const { data: avail, error: availErr } = await supabase.rpc("available_slots", {
    p_service_slug: row.services.slug,
    p_from: londonDay(newSlot),
    p_days: 1,
    p_exclude_booking_id: row.id,
  });
  if (availErr) return { ok: false, code: "ERROR", message: "Could not verify availability." };
  const offered: string[] = ((avail as { booking_day: string; slots: string[] }[] | null)?.[0]?.slots ?? []).map(
    (s) => new Date(s).toISOString()
  );
  if (!offered.includes(newSlot.toISOString())) {
    return { ok: false, code: "SLOT_INVALID", message: "That time is not available. Pick another slot." };
  }

  const { error } = await supabase
    .from("bookings")
    .update({ scheduled_at: newSlot.toISOString() })
    .eq("id", row.id)
    .in("status", ["pending_payment", "confirmed"]);
  if (error) {
    if (error.code === "23P01") {
      return { ok: false, code: "SLOT_TAKEN", message: "Someone just took that slot. Pick another." };
    }
    return { ok: false, code: "ERROR", message: error.message };
  }

  void bookingUpdatedEmail({
    email: row.clients?.email ?? "",
    reference: row.reference,
    title: row.services.name,
    when: newSlot.toISOString(),
    pricePence: row.total_pence,
    depositPence: row.deposit_pence,
    balancePence: row.balance_pence,
  });

  return { ok: true, message: `Moved to ${newSlot.toISOString()}` };
}
