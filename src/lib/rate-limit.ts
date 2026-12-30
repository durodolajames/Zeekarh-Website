/**
 * Minimal in-memory sliding-window rate limiter for route handlers.
 *
 * Honest limits: this is per server instance. Fine for local dev and as a
 * basic brake; when the site deploys to Vercel the platform sets
 * x-forwarded-for server-side (trusted there, spoofable locally), and if
 * booking spam ever becomes real we swap this for a shared store (Upstash or
 * a Supabase table) so all instances share one window.
 */

type Hits = number[];
const hits = new Map<string, Hits>();

export function allow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    // Bound memory: drop keys whose windows have fully expired.
    for (const [k, v] of hits) {
      if (v.every((t) => now - t > windowMs)) hits.delete(k);
    }
  }
  return true;
}

/** Best-effort client IP. On Vercel this header is set by the platform. */
export function ipOf(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : "local";
}
