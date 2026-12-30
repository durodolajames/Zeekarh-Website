import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Guard for every /api/admin route: requires a signed-in user whose profile
 * role is 'admin'. Returns the RLS-scoped client (the owner's own session —
 * never the service role) or null, in which case the route answers 401.
 */
export async function requireOwnerRequest() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle<{ role: "client" | "admin" }>();
  if (profile?.role !== "admin") return null;
  return supabase;
}

export function unauthorised() {
  return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
}

/** Best-effort client IP for admin rate limits. */
export function ipOf(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : "local";
}
