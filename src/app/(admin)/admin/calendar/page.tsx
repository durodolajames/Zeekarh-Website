import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { CalendarSettingsClient } from "@/components/admin/CalendarSettingsClient";

export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Calendar — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <CalendarSettingsClient />
    </>
  );
}
