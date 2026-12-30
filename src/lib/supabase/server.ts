import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Server client respecting RLS + the user's session.
 * Use in server components and route handlers acting on behalf of a user.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component — safe to ignore; proxy refreshes sessions.
          }
        },
      },
    },
  );
}

/**
 * ⚠️ SERVICE ROLE — bypasses ALL RLS. Server-side only, ever.
 * Never import from a "use client" file. Never in the proxy (Edge).
 *
 * Treatment notes and booking records are special-category health data under
 * UK GDPR (Art. 9) — this client is the one path that can read them across
 * clients, so keep it to webhooks, cron jobs and the owner dashboard.
 */
export function createServiceRoleClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}
