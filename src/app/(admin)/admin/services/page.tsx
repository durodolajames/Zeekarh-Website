import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { ServicesAdmin } from "@/components/admin/ServicesAdmin";

export const metadata = { title: "Service menu" };

export default async function ServicesPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Service menu — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <ServicesAdmin />
    </>
  );
}
