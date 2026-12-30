"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SITE } from "@/data/site";
import "./nav.css";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

export function Nav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 30);
    h();
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="announcement-bar" role="region" aria-label="Contact information">
        <div className="announcement-inner">
          <span className="announcement-item address">{SITE.address.announcement}</span>
        </div>
      </div>

      <nav className={`nav-wrap${scrolled ? " scrolled" : ""}`} aria-label="Main navigation">
        <Link href="/" className="nav-logo-btn" onClick={() => setMenuOpen(false)}>
          Zeekarh Cosmetics
        </Link>
        <ul className="nav-links-row">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={isActive(l.href) ? "active" : ""} aria-current={isActive(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/contact" className="nav-cta-btn">
          Book now
        </Link>
        <button
          className={`ham-btn${menuOpen ? " open" : ""}`}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      <div id="mobile-menu" className={`mobile-menu${menuOpen ? " open" : ""}`}>
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={isActive(l.href) ? "active" : ""}
            onClick={() => setMenuOpen(false)}
            tabIndex={menuOpen ? undefined : -1}
          >
            {l.label}
          </Link>
        ))}
        <Link href="/contact" className="mobile-book-btn" onClick={() => setMenuOpen(false)} tabIndex={menuOpen ? undefined : -1}>
          Book a consultation
        </Link>
      </div>
    </>
  );
}
