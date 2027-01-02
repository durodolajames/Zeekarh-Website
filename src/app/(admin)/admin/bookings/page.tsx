import { Suspense } from "react";
import { BookingsClient } from "@/components/admin/BookingsClient";
import { requireOwner } from "@/lib/admin";
import { getPublicServices } from "@/lib/public-catalog";

export const metadata = { title: "Bookings" };

export default async function BookingsPage() {
  await requireOwner();
  // Live catalogue for the desk-booking launcher (prices + admin-added services).
  const services = await getPublicServices();
  return (
    <>
      <div className="admin-head">
        <h1>Bookings</h1>
      </div>
      <Suspense fallback={<p className="admin-empty">Loading…</p>}>
        <BookingsClient services={services} />
      </Suspense>
    </>
  );
}
