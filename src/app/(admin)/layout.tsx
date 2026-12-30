import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Zeekarh Admin", template: "%s | Zeekarh Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <span className="admin-brand">Zeekarh <em>Admin</em></span>
        <nav className="admin-nav">
          <Link href="/admin">Diary</Link>
          <Link href="/admin/bookings">Bookings</Link>
          <Link href="/admin/calendar">Calendar</Link>
          <Link href="/admin/clients">Clients</Link>
          <Link href="/admin/settings">Settings</Link>
          <Link href="/" target="_blank">View site ↗</Link>
        </nav>
      </header>
      <main className="admin-main">{children}</main>
    </div>
  );
}
