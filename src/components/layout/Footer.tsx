import Link from "next/link";
import { SITE } from "@/data/site";
import "./footer.css";

const NAVIGATE = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
];

const ICON_PROPS = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const SOCIALS = [
  {
    ...SITE.social.instagram,
    icon: (
      <svg {...ICON_PROPS}>
        <rect x="3" y="3" width="18" height="18" rx="5" ry="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    ...SITE.social.tiktok,
    icon: (
      <svg {...ICON_PROPS}>
        <path d="M14 4v8.5a4.5 4.5 0 1 1-4.5-4.5" />
        <path d="M14 4c1 2 2.8 3.2 5 3.4" />
      </svg>
    ),
  },
];

export function Footer() {
  return (
    <footer>
      <div className="footer-root">
        <div className="footer-grid">
          {/* ── Brand col ── */}
          <div className="footer-brand-col">
            <Link href="/" className="footer-brand-name">
              Zeekarh Cosmetics
            </Link>
            <p className="footer-brand-tagline">
              Clinical skincare rooted in science, delivered with care. Based in Leeds, UK.
            </p>
            <p className="footer-col-heading" style={{ marginBottom: "0.8rem" }}>Follow Us</p>
            <div className="footer-socials">
              {SOCIALS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="footer-social-link"
                  target="_blank"
                  rel="noreferrer"
                  aria-label={link.label}
                  title={link.label}
                >
                  {link.icon}
                </a>
              ))}
            </div>
          </div>

          {/* ── Navigation col ── */}
          <nav aria-label="Footer">
            <p className="footer-col-heading">Navigate</p>
            <ul className="footer-nav-list">
              {NAVIGATE.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className="footer-nav-btn">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ── Contact col ── */}
          <div>
            <p className="footer-col-heading">Get in Touch</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              <a href={`mailto:${SITE.email}`} className="footer-info-line">
                {SITE.email}
              </a>
              <a href={SITE.phoneHref} className="footer-info-line">
                {SITE.phoneDisplay}
              </a>
              <a href={SITE.social.whatsappFooter} target="_blank" rel="noreferrer" className="footer-info-line">
                WhatsApp us
              </a>
              <a
                href={SITE.address.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="footer-info-line"
                style={{ marginTop: "0.4rem" }}
              >
                {SITE.address.line1}
                <br />
                {SITE.address.line2}
                <br />
                {SITE.address.line3}
              </a>
            </div>
          </div>

          {/* ── Hours col ── */}
          <div>
            <p className="footer-col-heading">Opening Hours</p>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {SITE.hours.map(({ day, hours }) => (
                <div key={day} className="footer-hours-row">
                  <span className="footer-hours-day">{day}</span>
                  <span className="footer-hours-val">{hours}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Bottom bar ── */}
        <div className="footer-bottom" style={{ justifyContent: "center" }}>
          <p className="footer-copy" style={{ textAlign: "center" }}>
            © {new Date().getFullYear()} {SITE.name}. All rights reserved.
            <br />
            Made by{" "}
            <a
              href={SITE.developer.href}
              target="_blank"
              rel="noreferrer"
              style={{ color: "inherit", textDecoration: "underline" }}
            >
              {SITE.developer.name}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
