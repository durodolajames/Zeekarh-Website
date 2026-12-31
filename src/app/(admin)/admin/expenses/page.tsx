import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { ExpensesClient } from "@/components/admin/ExpensesClient";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Expenses — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <ExpensesClient />
    </>
  );
}
