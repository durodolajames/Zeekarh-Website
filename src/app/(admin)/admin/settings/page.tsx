import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const metadata = { title: "Booking rules" };

export default async function SettingsPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Booking rules — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <SettingsClient />
    </>
  );
}
