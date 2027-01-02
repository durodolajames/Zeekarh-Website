import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { CalendarSettingsClient } from "@/components/admin/CalendarSettingsClient";
import { TimelineGantt } from "@/components/admin/TimelineGantt";
import { getPublicServices } from "@/lib/public-catalog";

export const metadata = { title: "Calendar" };

export default async function CalendarPage() {
  const { ownerName } = await requireOwner();
  // Live catalogue for the click-to-book launcher — admin price edits and
  // admin-added services appear without a deploy.
  const services = await getPublicServices();
  return (
    <>
      <div className="admin-head">
        <h1>Calendar — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <TimelineGantt services={services} />
      <div className="admin-block" id="rules">
        <h2>Diary rules</h2>
        <p className="admin-small">Opening hours and blocked days below drive the timeline and the public booking flow together.</p>
      </div>
      <CalendarSettingsClient />
    </>
  );
}

