import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireOwnerRequest, unauthorised } from "@/lib/admin-api";

/**
 * GET /api/admin/expenses/[id]/receipt — short-lived signed URL for the
 * stored receipt (private bucket; reads happen server-side only).
 */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const supabase = await requireOwnerRequest();
  if (!supabase) return unauthorised();
  const { id } = await ctx.params;

  const { data: expense } = await supabase
    .from("expenses")
    .select("receipt_url")
    .eq("id", id)
    .maybeSingle<{ receipt_url: string | null }>();
  const path = expense?.receipt_url;
  if (!path) return NextResponse.json({ error: "No receipt on file." }, { status: 404 });

  const { data: signed, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(path, 300);
  if (error || !signed) {
    return NextResponse.json({ error: "Couldn't generate the receipt link." }, { status: 500 });
  }
  return NextResponse.json({ url: signed.signedUrl });
}
