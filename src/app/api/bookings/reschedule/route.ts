import { NextResponse } from "next/server";
import { normalizePhone, rescheduleBooking } from "@/lib/booking";
import { allow, ipOf } from "@/lib/rate-limit";

/**
 * POST /api/bookings/reschedule — { reference, phone, slot } → move the
 * booking to a new engine-verified slot. The deposit (if paid) carries over.
 */
export async function POST(request: Request) {
  const ip = ipOf(request);
  if (!allow(`manage:${ip}`, 30, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts — please try again shortly." }, { status: 429 });
  }

  let body: { reference?: unknown; phone?: unknown; slot?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const reference = typeof body.reference === "string" ? body.reference.trim() : "";
  const phone = normalizePhone(typeof body.phone === "string" ? body.phone.trim() : "");
  const slot = typeof body.slot === "string" ? new Date(body.slot) : null;
  if (!/^ZK-[0-9A-F]{6}$/i.test(reference) || !/^\+\d{8,15}$/.test(phone)) {
    return NextResponse.json({ error: "Check the reference and phone number." }, { status: 400 });
  }
  if (!slot || Number.isNaN(slot.getTime()) || slot.getTime() < Date.now()) {
    return NextResponse.json({ error: "Pick a valid, upcoming time slot." }, { status: 400 });
  }

  try {
    const result = await rescheduleBooking(reference, phone, slot);
    if (!result.ok) {
      const status =
        result.code === "SLOT_TAKEN" || result.code === "SLOT_INVALID" || result.code === "TOO_LATE"
          ? 409
          : 404;
      return NextResponse.json({ error: result.message, code: result.code }, { status });
    }
    return NextResponse.json({ ok: true, message: result.message });
  } catch {
    return NextResponse.json({ error: "Reschedule failed. Please try again." }, { status: 502 });
  }
}
