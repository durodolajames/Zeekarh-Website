"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Admin shell: left sidebar on desktop, bottom tab bar on mobile —
 * mirroring the reference app's layout. All admin pages nest inside it.
 */
const PRIMARY = [
  { label: "Diary", href: "/admin" },
  { label: "Bookings", href: "/admin/bookings" },
  { label: "Timeline", href: "/admin/calendar" },
  { label: "Clients", href: "/admin/clients" },
  { label: "Payments", href: "/admin/payments" },
];

const SECONDARY = [
  { label: "Service menu", href: "/admin/services" },
  { label: "Testimonials", href: "/admin/testimonials" },
  { label: "Gallery", href: "/admin/gallery" },
  { label: "Hours & blocks", href: "/admin/calendar#rules" },
  { label: "Settings", href: "/admin/settings" },
  { label: "Reports", href: "/admin/reports" },
  { label: "Expenses", href: "/admin/expenses" },
  { label: "Audit log", href: "/admin/audit" },
];

const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(`${href}/`) || pathname === href;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);

  // The login page stands alone — no shell.
  if (pathname === "/admin/login") return <>{children}</>;

  const navLink = (item: { label: string; href: string }) => (
    <Link
      key={item.href}
      href={item.href}
      className={`admin-side-link${isActive(pathname, item.href) ? " active" : ""}`}
    >
      {item.label}
    </Link>
  );

  return (
    <div className="admin-shell">
      {/* Desktop sidebar */}
      <aside className={`admin-sidebar${expanded ? " expanded" : ""}`}>
        <Link href="/admin" className="admin-brand">
          Zeekarh <em>Admin</em>
        </Link>
        <nav className="admin-side-nav">
          <p className="admin-side-heading">Clinic</p>
          {PRIMARY.map(navLink)}
          <p className="admin-side-heading">Back office</p>
          {SECONDARY.map(navLink)}
        </nav>
        <div className="admin-side-footer">
          <Link href="/" target="_blank" className="admin-side-link">
            View site ↗
          </Link>
        </div>
      </aside>

      {/* Page body */}
      <div className="admin-body">
        <main className="admin-main">{children}</main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="admin-tabbar">
        {PRIMARY.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`admin-tab${isActive(pathname, item.href) ? " active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
        <button
          type="button"
          className={`admin-tab${expanded ? " active" : ""}`}
          onClick={() => setExpanded((v) => !v)}
        >
          More
        </button>
      </nav>

      {expanded && (
        <div className="admin-more-sheet" onClick={() => setExpanded(false)}>
          {SECONDARY.map((item) => (
            <Link key={item.href} href={item.href} className="admin-more-link">
              {item.label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="admin-more-link">
            View site ↗
          </Link>
        </div>
      )}
    </div>
  );
}
