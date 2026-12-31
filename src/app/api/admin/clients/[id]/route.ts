import { NextResponse } from "next/server";
import { normalizePhone } from "@/lib/booking";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/** GET /api/admin/clients/[id] — profile, history and money stats. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;

  const { data: client, error } = await supabase
    .from("clients")
    .select("id, full_name, phone, email, date_of_birth, notes, deleted_at, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!client || client.deleted_at) return NextResponse.json({ error: "Client not found." }, { status: 404 });

  const [bookingsQ, paymentsQ] = await Promise.all([
    supabase
      .from("bookings")
      .select(
        `id, reference, scheduled_at, duration_minutes, status, payment_status,
         total_pence, amount_paid_pence, balance_pence, services ( name )`
      )
      .eq("client_id", id)
      .order("scheduled_at", { ascending: false }),
    supabase
      .from("payments")
      .select("amount_pence, status, created_at")
      .eq("client_id", id),
  ]);

  const bookings = bookingsQ.data ?? [];
  const collected = (paymentsQ.data ?? [])
    .filter((p: { status: string }) => p.status === "success")
    .reduce((s, p: { amount_pence: number }) => s + p.amount_pence, 0);
  const outstanding = bookings.reduce(
    (s: number, b: { status: string; balance_pence: number }) =>
      ["confirmed", "completed", "in_progress"].includes(b.status) ? s + Math.max(b.balance_pence, 0) : s,
    0
  );

  return NextResponse.json({
    client,
    bookings,
    stats: {
      visits: bookings.filter((b: { status: string }) =>
        ["confirmed", "completed", "in_progress", "no_show"].includes(b.status)
      ).length,
      collectedPence: collected,
      outstandingPence: outstanding,
    },
  });
}

/** PATCH /api/admin/clients/[id] — edit name / phone / email / notes / DOB. */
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

  const patch: Record<string, unknown> = {};
  if (body.full_name !== undefined) {
    const name = String(body.full_name).trim();
    if (name.length < 2) return NextResponse.json({ error: "Enter a name." }, { status: 400 });
    patch.full_name = name;
  }
  if (body.phone !== undefined) {
    const phone = normalizePhone(String(body.phone).trim());
    if (!/^\+\d{8,15}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    }
    patch.phone = phone;
  }
  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "That email doesn't look right." }, { status: 400 });
    }
    patch.email = email || null;
  }
  if (body.notes !== undefined) patch.notes = String(body.notes).slice(0, 2000) || null;
  if (body.date_of_birth !== undefined) {
    patch.date_of_birth = typeof body.date_of_birth === "string" && body.date_of_birth ? body.date_of_birth : null;
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("clients")
    .update(patch)
    .eq("id", id)
    .select("id, full_name, phone, email, date_of_birth, notes")
    .single();
  if (error) {
    const msg = error.code === "23505" ? "That phone number belongs to another client." : error.message;
    return NextResponse.json({ error: msg }, { status: error.code === "23505" ? 409 : 500 });
  }
  return NextResponse.json({ client: data });
}
