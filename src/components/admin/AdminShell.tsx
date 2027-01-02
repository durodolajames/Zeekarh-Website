"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Admin shell: left sidebar on desktop, bottom tab bar on mobile —
 * mirroring prototypes/zeekarh-admin-redesign.html. All admin pages nest inside it.
 */
const GROUPS: { heading: string; items: { label: string; href: string }[] }[] = [
  {
    heading: "Today",
    items: [
      { label: "Diary", href: "/admin" },
      { label: "Calendar", href: "/admin/calendar" },
      { label: "Bookings", href: "/admin/bookings" },
    ],
  },
  {
    heading: "Money",
    items: [
      { label: "Payments", href: "/admin/payments" },
      { label: "Expenses", href: "/admin/expenses" },
      { label: "Reports", href: "/admin/reports" },
    ],
  },
  {
    heading: "Clinic",
    items: [
      { label: "Service menu", href: "/admin/services" },
      { label: "Clients", href: "/admin/clients" },
      { label: "Testimonials", href: "/admin/testimonials" },
      { label: "Gallery", href: "/admin/gallery" },
    ],
  },
  {
    heading: "Setup",
    items: [
      { label: "Hours & blocks", href: "/admin/calendar#rules" },
      { label: "Settings", href: "/admin/settings" },
      { label: "Audit log", href: "/admin/audit" },
    ],
  },
];

const ALL_ITEMS = GROUPS.flatMap((g) => g.items);

const TABBAR = [
  { label: "Diary", href: "/admin" },
  { label: "Bookings", href: "/admin/bookings" },
  { label: "Calendar", href: "/admin/calendar" },
  { label: "Clients", href: "/admin/clients" },
  { label: "Payments", href: "/admin/payments" },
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
          {GROUPS.map((group) => (
            <div key={group.heading}>
              <p className="admin-side-heading">{group.heading}</p>
              {group.items.map(navLink)}
            </div>
          ))}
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
        {TABBAR.map((item) => (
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
          {ALL_ITEMS.filter((item) => !TABBAR.some((t) => t.href === item.href)).map((item) => (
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
