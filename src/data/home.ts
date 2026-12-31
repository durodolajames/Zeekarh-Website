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
  /** 1 = UK, 2 = US in the pricing row; flag files live in /public/images.
   *  Matches the Fresha menu (Skin Consultation, £85 / $112). */
  pricing: [
    { code: "gb", label: "UK", val: "£85" },
    { code: "us", label: "US", val: "$112" },
  ],
  features: [
    "Comprehensive skin analysis",
    "8-month personalised skincare routine",
    "Product recommendations for your budget",
    "Guidance on where to purchase products",
  ],
  creditNote: "£20 credited towards your first in-clinic treatment",
};
