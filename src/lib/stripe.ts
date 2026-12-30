import Stripe from "stripe";

/**
 * Stripe client, server-side only. Null until STRIPE_SECRET_KEY is set to a
 * real (test or live) key — every caller must handle null, so the whole
 * booking flow works before the Stripe account exists.
 */
let client: Stripe | null = null;

export function stripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key || key === "sk_test_..." || key === "sk_live_...") return null;
  if (!client) client = new Stripe(key);
  return client;
}

/**
 * Signature verification only — HMAC-checked locally, so it works before a
 * Stripe account exists (the SDK needs SOME key string; verification itself
 * never calls the API). Null when no webhook secret is configured.
 */
let verifier: Stripe | null = null;

export function webhookVerifier(): Stripe | null {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || secret === "whsec_...") return null;
  if (!verifier) {
    const key = process.env.STRIPE_SECRET_KEY?.trim();
    verifier = new Stripe(
      key && key !== "sk_test_..." && key !== "sk_live_..." ? key : "whsec_verification_only"
    );
  }
  return verifier;
}
