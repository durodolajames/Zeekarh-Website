import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingsClient } from "@/components/admin/BookingsClient";
import { requireOwner } from "@/lib/admin";

export const metadata = { title: "Bookings" };

export default async function BookingsPage() {
  await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Bookings</h1>
      </div>
      <Suspense fallback={<p className="admin-empty">Loading…</p>}>
        <BookingsClient />
      </Suspense>
    </>
  );
}
