import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/booking";
import { allow, ipOf } from "@/lib/rate-limit";

/**
 * GET /api/availability?service=<slug>
 * → { days: [{ date: "YYYY-MM-DD", slots: ["<iso>", …] }] } (Europe/London days)
 */
export async function GET(request: Request) {
  const ip = ipOf(request);
  if (!allow(`avail:${ip}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const slug = new URL(request.url).searchParams.get("service") ?? "";
  try {
    const days = await getAvailability(slug);
    if (!days) {
      return NextResponse.json({ error: "Unknown treatment." }, { status: 404 });
    }
    return NextResponse.json({ days });
  } catch {
    return NextResponse.json({ error: "Availability lookup failed." }, { status: 502 });
  }
}
