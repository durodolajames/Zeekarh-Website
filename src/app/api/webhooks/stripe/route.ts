import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { webhookVerifier } from "@/lib/stripe";
import { bookingConfirmedEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * POST /api/webhooks/stripe — the ONLY place a payment becomes real.
 * Verifies the Stripe signature before touching the database (never trust the
 * client), records a verified payments row (the DB trigger re-syncs the
 * booking's paid amounts), confirms the booking, and emails the client.
 * Idempotent: unique provider_ref makes replays no-ops.
 *
 * Live: register https://<domain>/api/webhooks/stripe in the Stripe dashboard
 * (checkout.session.completed + charge.refunded) and copy its whsec_ into
 * STRIPE_WEBHOOK_SECRET. Local: stripe listen --forward-to
 * localhost:3000/api/webhooks/stripe gives a local whsec_.
 */
export async function POST(request: Request) {
  const verifier = webhookVerifier();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
  if (!verifier || !secret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature") ?? "";
  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = await verifier.webhooks.constructEventAsync(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const reference = session.metadata?.reference;
    if (reference) {
      const { data: booking } = await supabase
        .from("bookings")
        .select(
          `id, status, payment_status, scheduled_at, total_pence, deposit_pence, balance_pence,
           services ( name ), clients ( email )`
        )
        .eq("reference", reference)
        .maybeSingle<{
          id: string;
          status: string;
          scheduled_at: string;
          total_pence: number;
          deposit_pence: number;
          balance_pence: number;
          services: { name: string } | null;
          clients: { email: string | null } | null;
        }>();

      if (booking) {
        const providerRef =
          typeof session.payment_intent === "string" && session.payment_intent
            ? session.payment_intent
            : session.id;
        const { data: existing } = await supabase
          .from("payments")
          .select("id")
          .eq("provider_ref", providerRef)
          .maybeSingle();
        if (!existing) {
          await supabase.from("payments").insert({
            booking_id: booking.id,
            provider: "stripe",
            provider_ref: providerRef,
            amount_pence: session.amount_total ?? 0,
            currency: (session.currency ?? "gbp").toUpperCase(),
            status: "success",
            webhook_verified: true,
            raw_response: { session_id: session.id, event: event.id },
            paid_at: new Date().toISOString(),
          });
        }
        // Confirm, but never downgrade a later status (reschedules etc.).
        if (booking.status === "pending_payment") {
          await supabase.from("bookings").update({ status: "confirmed" }).eq("id", booking.id);
        }

        if (booking.status === "pending_payment") {
          await bookingConfirmedEmail({
            email: booking.clients?.email ?? "",
            reference,
            title: booking.services?.name ?? "Treatment",
            when: booking.scheduled_at,
            pricePence: booking.total_pence,
            depositPence: booking.deposit_pence,
            balancePence: booking.balance_pence,
          });
        }
      }
    }
  }

  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const paymentIntent =
      typeof charge.payment_intent === "string" ? charge.payment_intent : null;
    if (paymentIntent) {
      // Keep the original booking/client linkage; refunds are their own
      // payments rows and the sync trigger nets them against the booking.
      const { data: orig } = await supabase
        .from("payments")
        .select("booking_id, client_id")
        .eq("provider_ref", paymentIntent)
        .maybeSingle();
      const refundRef = `re_${charge.id}`;
      const { data: existing } = await supabase
        .from("payments")
        .select("id")
        .eq("provider_ref", refundRef)
        .maybeSingle();
      if (!existing) {
        await supabase.from("payments").insert({
          booking_id: orig?.booking_id ?? null,
          client_id: orig?.client_id ?? null,
          provider: "stripe",
          provider_ref: refundRef,
          amount_pence: charge.amount_refunded ?? charge.amount,
          currency: (charge.currency ?? "gbp").toUpperCase(),
          status: "refunded",
          webhook_verified: true,
          raw_response: { charge_id: charge.id, event: event.id },
        });
      }
    }
  }

  return NextResponse.json({ received: true });
}
