import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { AuditClient } from "@/components/admin/AuditClient";

export const metadata = { title: "Audit log" };

export default async function AuditPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Audit log — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <AuditClient />
    </>
  );
}
