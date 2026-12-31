import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { PaymentsClient } from "@/components/admin/PaymentsClient";

export const metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Payments — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <PaymentsClient />
    </>
  );
}
