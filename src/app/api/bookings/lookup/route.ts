import { NextResponse } from "next/server";
import { lookupBooking, normalizePhone } from "@/lib/booking";
import { allow, ipOf } from "@/lib/rate-limit";

const PHONE_RE = /^\+\d{8,15}$/;

/**
 * POST /api/bookings/lookup — { reference, phone } → booking summary for the
 * self-service page. Phone must match the booking's client (normalised), so a
 * guessed reference alone reveals nothing.
 */
export async function POST(request: Request) {
  const ip = ipOf(request);
  if (!allow(`manage:${ip}`, 30, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts — please try again shortly." }, { status: 429 });
  }

  let body: { reference?: unknown; phone?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const reference = typeof body.reference === "string" ? body.reference.trim() : "";
  const phone = normalizePhone(typeof body.phone === "string" ? body.phone.trim() : "");
  if (!/^ZK-[0-9A-F]{6}$/i.test(reference) || !PHONE_RE.test(phone)) {
    return NextResponse.json({ error: "Check the reference and phone number." }, { status: 400 });
  }

  try {
    const booking = await lookupBooking(reference, phone);
    if (!booking) {
      return NextResponse.json(
        { error: "No booking matches that reference and phone number." },
        { status: 404 }
      );
    }
    return NextResponse.json({ booking });
  } catch {
    return NextResponse.json({ error: "Lookup failed. Please try again." }, { status: 502 });
  }
}
