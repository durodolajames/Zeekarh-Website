import { NextResponse } from "next/server";
import { createBooking, normalizePhone } from "@/lib/booking";
import { allow, ipOf } from "@/lib/rate-limit";

const PHONE_RE = /^\+\d{8,15}$/; // normalised E.164-ish, see normalizePhone
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Body = {
  service?: unknown;
  slot?: unknown;
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  notes?: unknown;
  agreePolicy?: unknown;
};

/**
 * POST /api/bookings — create a pending_payment booking (slot held).
 * Stripe Checkout + the signed webhook attach to this in the next slice;
 * until then the hold is real and self-expires after the TTL.
 */
export async function POST(request: Request) {
  // Brake for bots: ten booking attempts per IP per 10 minutes.
  const ip = ipOf(request);
  if (!allow(`book:${ip}`, 10, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts — please try again in a few minutes." },
      { status: 429 }
    );
  }

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const service = typeof body.service === "string" ? body.service : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const phone = normalizePhone(typeof body.phone === "string" ? body.phone.trim() : "");
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const notes = typeof body.notes === "string" ? body.notes : "";
  const slot = typeof body.slot === "string" ? new Date(body.slot) : null;

  if (!slot || Number.isNaN(slot.getTime()) || slot.getTime() < Date.now()) {
    return NextResponse.json({ error: "Pick a valid, upcoming time slot." }, { status: 400 });
  }
  if (name.length < 2 || name.length > 120) {
    return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
  }
  if (!PHONE_RE.test(phone)) {
    return NextResponse.json({ error: "Please enter a valid phone number." }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || email.length > 200) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (notes.length > 1000) {
    return NextResponse.json({ error: "Notes are too long (1000 characters max)." }, { status: 400 });
  }
  if (body.agreePolicy !== true) {
    return NextResponse.json(
      { error: "Please agree to the booking and cancellation policy." },
      { status: 400 }
    );
  }

  try {
    const result = await createBooking({
      serviceSlug: service,
      slot,
      name,
      phone,
      email,
      notes,
    });
    if (!result.ok) {
      const status = result.code === "SLOT_TAKEN" || result.code === "SLOT_INVALID" ? 409 : 400;
      return NextResponse.json({ error: result.message, code: result.code }, { status });
    }
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Booking failed. Please try again." }, { status: 502 });
  }
}
