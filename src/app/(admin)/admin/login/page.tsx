import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/AccountControls";

export const metadata: Metadata = {
  title: "Owner login",
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  return <LoginForm denied={denied === "1"} />;
}
