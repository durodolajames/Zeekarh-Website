import { LogoutButton } from "@/components/admin/AccountControls";
import { requireOwner } from "@/lib/admin";
import { GalleryAdmin } from "@/components/admin/GalleryAdmin";

export const metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const { ownerName } = await requireOwner();
  return (
    <>
      <div className="admin-head">
        <h1>Gallery — {ownerName.split(" ")[0]}</h1>
        <LogoutButton />
      </div>
      <GalleryAdmin />
    </>
  );
}
