import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { TestimonialsAdmin } from "@/components/admin/TestimonialsAdmin";

export const metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Testimonials — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <TestimonialsAdmin />
    </>
  );
}
