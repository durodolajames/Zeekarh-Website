import { NextResponse } from "next/server";
import { cancelBooking, normalizePhone } from "@/lib/booking";
import { allow, ipOf } from "@/lib/rate-limit";

/**
 * POST /api/bookings/cancel — { reference, phone } → cancel the booking.
 * Refused inside the cancellation cutoff (settings, default 24h) — by then
 * changes need a phone call or WhatsApp.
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
  if (!/^ZK-[0-9A-F]{6}$/i.test(reference) || !/^\+\d{8,15}$/.test(phone)) {
    return NextResponse.json({ error: "Check the reference and phone number." }, { status: 400 });
  }

  try {
    const result = await cancelBooking(reference, phone);
    if (!result.ok) {
      const status = result.code === "TOO_LATE" ? 409 : 404;
      return NextResponse.json({ error: result.message, code: result.code }, { status });
    }
    return NextResponse.json({ ok: true, message: result.message });
  } catch {
    return NextResponse.json({ error: "Cancellation failed. Please try again." }, { status: 502 });
  }
}
