/**
 * Owner-facing content for the home page. Hardcoded in App.jsx before.
 *
 * The testimonials are database-driven now (admin → Testimonials; homepage
 * section hides until real reviews are published) — see supabase/migrations/
 * 0007_testimonials_admin_grants.sql.
 */
export const STATS = [
  { num: "600+", label: "Happy clients" },
  { num: "200+", label: "Treatments offered" },
  { num: "5★", label: "Client experience" },
];

export const CONSULTATION = {
  // Price is NOT hardcoded here — the contact page and home strip read the
  // live services table (getPublicServices) so admin edits show everywhere.
  features: [
    "Comprehensive skin analysis",
    "8-month personalised skincare routine",
    "Product recommendations for your budget",
    "Guidance on where to purchase products",
  ],
  creditNote: "£20 credited towards your first in-clinic treatment",
};
