/**
 * Owner-facing content for the home page. Hardcoded in App.jsx before.
 *
 * TODO (Phase 0 content pass): the testimonials are unattributed placeholders.
 * Under the DMCC Act 2024 only genuine reviews may be shown — swap these for
 * real, dated client reviews (or remove the section) before launch.
 */
export const STATS = [
  { num: "600+", label: "Happy clients" },
  { num: "200+", label: "Treatments offered" },
  { num: "5★", label: "Client experience" },
];

export const TESTIMONIALS = [
  {
    quote:
      "My skin has never looked better. The consultation was thorough and the personalized routine actually works.",
    name: "Sarah M.",
    city: "London",
  },
  {
    quote:
      "Finally found a skincare expert who listens. The virtual consultation was so convenient and the results speak for themselves.",
    name: "Amanda K.",
    city: "New York",
  },
  {
    quote:
      "Professional, luxurious, and effective. Zeekarh Cosmetics has become an essential part of my self-care routine.",
    name: "Chioma O.",
    city: "Lagos",
  },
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
