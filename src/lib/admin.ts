import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Guards an /admin server page: requires a signed-in user whose profile role
 * is 'admin' (RLS enforces the same rule at the data layer).
 */
export async function requireOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle<{ full_name: string; role: "client" | "admin" }>();
  if (profile?.role !== "admin") redirect("/admin/login?denied=1");

  return { supabase, userId: user.id, ownerName: profile?.full_name ?? "Owner" };
}

/** YYYY-MM-DD for an instant, in the business timezone. */
export function adminLondonDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(d);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** ISO start/end (inclusive/exclusive) of a London calendar day. */
export function londonDayBounds(day: string): { start: string; end: string } {
  const noon = new Date(`${day}T12:00:00Z`);
  const local = new Date(noon.toLocaleString("en-US", { timeZone: "Europe/London" }));
  const offsetMin = Math.round((noon.getTime() - local.getTime()) / 60_000);
  const sign = offsetMin >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  const off = `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`;
  return {
    start: `${day}T00:00:00${off}`,
    end: `${addDays(day, 1)}T00:00:00${off}`,
  };
}
