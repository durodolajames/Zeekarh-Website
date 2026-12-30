import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { ManageClients } from "@/components/admin/ManageClients";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Clients — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <ManageClients />
    </>
  );
}
