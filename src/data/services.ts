/**
 * The treatment catalogue shown on /services and the home-page services strip.
 *
 * Mirrors the clinic's live Fresha booking menu (transcribed 2026-12-30), which
 * is the source of truth: same categories, names, per-session durations and
 * published GBP prices. Slugs match `services.slug` in
 * supabase/migrations/0002_seed.sql, so Phase 2 can join the site to the
 * database by id. "From £X" marks services whose price depends on the area or
 * course; the booking DB stores the same base figure.
 */

export type ServiceCategory =
  | "Consultation"
  | "Facials"
  | "Chemical Peels"
  | "Micro Needling"
  | "Skin Tag Removal"
  | "Customized Peel & Microneedling";

/** Order matters: it is the order of the filter pills on /services. */
export const SERVICE_FILTERS = [
  "All",
  "Consultation",
  "Facials",
  "Chemical Peels",
  "Micro Needling",
  "Skin Tag Removal",
  "Customized Peel & Microneedling",
] as const;

export type Service = {
  /** Stable id — matches the Supabase `services.slug` seed (Phase 2 routes). */
  slug: string;
  category: ServiceCategory;
  title: string;
  description: string;
  /** Duration of ONE session; courses repeat this session (protocol in the description). */
  durationMinutes: number;
  duration: string;
  /** Display price, as published on Fresha. */
  price: string;
  /** Photo shown on the card and detail page; falls back to the category image. */
  image?: string;
  tag?: string;
};

/** The in-person "start here" consult featured in the booking wizard banner. */
export const CONSULT_SLUG = "new-client-consultation-treatment";
/** The skin consult whose price the contact page and home strip display. */
export const SKIN_CONSULT_SLUG = "skin-consultation";

/** Category-level photos — used when a treatment has no specific image. */
export const CATEGORY_IMAGES: Record<ServiceCategory, string> = {
  Consultation: "/images/service_consultation.jpg",
  Facials: "/images/skinana.jpg",
  "Chemical Peels": "/images/service_peels.jpg",
  "Micro Needling": "/images/service_microneedling.webp",
  "Skin Tag Removal": "/images/IMG_0085.PNG",
  "Customized Peel & Microneedling": "/images/Zee.jpg",
};

export function serviceImage(s: Service): string {
  // next/image can only serve local paths here (no remote hostnames are
  // configured), so an external photo falls back to the category image.
  const own = s.image && s.image.startsWith("/") ? s.image : undefined;
  return own ?? CATEGORY_IMAGES[s.category];
}

export const SERVICES: Service[] = [
  {
    slug: "skin-consultation",
    image: "/images/Zee.jpg",
    category: "Consultation",
    title: "Skin Consultation",
    description:
      "A comprehensive skin analysis, an 8-month personalised skincare routine, and product recommendations tailored to your skin type, concerns, and budget — all virtual. £20 of the fee is credited towards an in-clinic treatment within one month.",
    durationMinutes: 30,
    duration: "30 min",
    price: "£85",
    tag: "Virtual",
  },
  {
    slug: "new-client-consultation-treatment",
    image: "/images/service_consultation.jpg",
    category: "Consultation",
    title: "New Client Consultation & Treatment",
    description:
      "The perfect starting point: we assess your skin in person, discuss your goals, and build a simple, effective home routine — then you get a 45-minute express facial the same day. Advanced treatments (microneedling, medium-depth peels) are planned for future visits.",
    durationMinutes: 80,
    duration: "1 h 20 min",
    price: "£140",
    tag: "Start here",
  },
  {
    slug: "leave-it-to-zee",
    image: "/images/Glow.jpeg",
    category: "Facials",
    title: "Leave It To Zee",
    description:
      "100% customised on the day: we assess your skin and blend different modalities — deep hydration, clearing, smoothing, or barrier healing — to target your exact concerns. Ideal for a truly personalised, multi-benefit treatment.",
    durationMinutes: 60,
    duration: "1 h",
    price: "£95",
  },
  {
    slug: "hydroderm-facial",
    image: "/images/skinana.jpg",
    category: "Facials",
    title: "Hydroderm Facial",
    description:
      "A specialised vacuum and water-infused serums gently clear out pores, remove dead skin cells, and flood the skin with hydration. Refreshing and perfect for all skin types, especially dry, dull, or sensitive skin. Best booked every 4–6 weeks.",
    durationMinutes: 60,
    duration: "1 h",
    price: "£80",
  },
  {
    slug: "acne-fix",
    image: "/images/skinana2.jpeg",
    category: "Facials",
    title: "Acne Fix",
    description:
      "Extractions, enzyme masks, and LED light therapy oxygenate the skin and target surface bacteria, helping to dry out pimples and prevent future breakouts. Perfect for acne-prone skin; not suitable for anyone currently using roaccutane.",
    durationMinutes: 60,
    duration: "1 h",
    price: "£95",
  },
  {
    slug: "deep-cleanse-sculpt-facial",
    category: "Facials",
    title: "Deep Cleanse & Sculpt Facial",
    description:
      "A results-driven facial that deeply cleanses, decongests, and refreshes the skin while sculpting facial contours — impurities removed, pores unclogged, circulation boosted for a clearer, more refined complexion.",
    durationMinutes: 45,
    duration: "45 min",
    price: "£70",
  },
  {
    slug: "dermaplaning-facial",
    category: "Facials",
    title: "Dermaplaning Facial",
    description:
      "A gentle scalpel exfoliation removes dead skin cells and fine vellus hair (peach fuzz), instantly revealing smoother, brighter skin with a flawless makeup base. Not suitable for inflamed acne or an impaired skin barrier.",
    durationMinutes: 50,
    duration: "50 min",
    price: "£85",
  },
  {
    slug: "no-makeup-glow",
    category: "Facials",
    title: "No-Makeup Glow",
    description:
      "Revives dull, dehydrated complexions — ideal before a special event or for a naturally radiant look. A gentle peel application boosts brightness with no downtime required.",
    durationMinutes: 45,
    duration: "45 min",
    price: "£98",
  },
  {
    slug: "biorepeel-dermaplaning",
    category: "Facials",
    title: "BioRePeel & Dermaplaning",
    description:
      "Dermaplaning removes dead skin and peach fuzz for an instantly smoother surface while BioRePeel works deeper on fine lines, pigmentation, acne, and texture. Immediate smoothness, long-term rejuvenation. Not suitable for inflamed acne or an impaired skin barrier.",
    durationMinutes: 60,
    duration: "1 h",
    price: "£105",
  },
  {
    slug: "total-skin-reset",
    image: "/images/image0.jpeg",
    category: "Chemical Peels",
    title: "Total Skin Reset",
    description:
      "A gentle peel that lifts away dull, dead skin cells: fine lines soften, tone evens out, and collagen renewal is boosted. Suitable for acne, hyperpigmentation, and redness. Consultation and skin prep required; best in sessions every 3 weeks.",
    durationMinutes: 45,
    duration: "45 min",
    price: "From £110",
    tag: "Consult first",
  },
  {
    slug: "ultimate-glass-skin",
    category: "Chemical Peels",
    title: "The Ultimate Glass Skin",
    description:
      "Microneedling and BioRePeel combined: micro-channels let the peel act deeper, smoothing fine lines, reducing pigmentation, and restoring clarity for the coveted glass-skin look. Best for intensive rejuvenation; one session every 3 weeks.",
    durationMinutes: 65,
    duration: "1 h 5 min",
    price: "£115",
  },
  {
    slug: "biorepeel-ci3-face",
    category: "Chemical Peels",
    title: "BioRePeel CI3 Face",
    description:
      "A next-generation biphasic peel with minimal downtime: gently exfoliates, stimulates collagen, and nourishes with amino acids and vitamins to soften fine lines, acne, pigmentation, and uneven texture. Also ideal as a facial add-on or maintenance plan — a course of 4–6 sessions for lasting results.",
    durationMinutes: 45,
    duration: "45 min",
    price: "£95",
    tag: "No downtime",
  },
  {
    slug: "cosmelan-method",
    category: "Chemical Peels",
    title: "Cosmelan Method",
    description:
      "The strongest depigmenting treatment — a 2-month programme for moderate to severe hyperpigmentation and freckles. Includes a 4-week prep kit, the in-clinic Cosmelan peel, and 6 weeks of home care with full aftercare. Detailed consultation required first.",
    durationMinutes: 70,
    duration: "1 h 10 min",
    price: "£990",
    tag: "2-month programme",
  },
  {
    slug: "microneedling-face-neck",
    category: "Micro Needling",
    title: "Microneedling — Face & Neck",
    description:
      "Controlled micro-channels trigger the skin's healing response: more collagen and elastin, better texture and firmness, softer fine lines, pores, acne scars, and uneven tone. A course of one session every 4–5 weeks (usually 3–6 sessions).",
    durationMinutes: 60,
    duration: "up to 1 h",
    price: "From £100",
  },
  {
    slug: "scar-revision-therapy",
    category: "Micro Needling",
    title: "Scar Revision Therapy",
    description:
      "Microneedling combined with a peel stimulates collagen to smooth atrophic acne scars — more even tone and texture, with visible reduction in scarring over time. Not suitable for active acne; consultation required. One session every 3 weeks.",
    durationMinutes: 60,
    duration: "1 h",
    price: "From £180",
    tag: "Advanced",
  },
  {
    slug: "stretch-mark-revision-therapy",
    category: "Micro Needling",
    title: "Stretch Mark Revision Therapy",
    description:
      "Microneedling works with the skin's healing response to reduce the appearance of stretch marks — gradual remodelling for smoother, firmer, more even skin. One session every 3 weeks; price depends on the area treated.",
    durationMinutes: 50,
    duration: "50 min",
    price: "£180",
  },
  {
    slug: "micro-needling-exosomes-face",
    category: "Micro Needling",
    title: "Micro Needling + Exosomes (Face Only)",
    description:
      "Microneedling enhanced with exosomes for amplified recovery and renewal. Face only.",
    durationMinutes: 45,
    duration: "45 min",
    price: "£125",
  },
  {
    slug: "skin-tag-removal-1-20",
    category: "Skin Tag Removal",
    title: "Skin Tag Removal (1–20 lesions)",
    description:
      "Removes 1–20 benign skin tags / DPN (dermatosis papulosa nigra). The skin is properly numbed before the procedure. A consultation is required first — the consultation is free.",
    durationMinutes: 60,
    duration: "1 h",
    price: "From £90",
    tag: "Free consult first",
  },
  {
    slug: "skin-tag-removal-20-50",
    category: "Skin Tag Removal",
    title: "Skin Tag Removal (20–50 lesions)",
    description:
      "Removes 20–50 benign skin tags / DPN (dermatosis papulosa nigra). The skin is properly numbed before the procedure. A consultation is required first — the consultation is free.",
    durationMinutes: 90,
    duration: "1 h 30 min",
    price: "From £130",
    tag: "Free consult first",
  },
  {
    slug: "celestial-glow",
    image: "/images/Zee.jpg",
    category: "Customized Peel & Microneedling",
    title: "Celestial Glow",
    description:
      "Signature combination of microneedling, a chemical peel, and a peel booster to refine texture, brighten tone, and restore radiance — for uneven texture, hyperpigmentation, post-acne marks, scarring, and fine lines. Part of a structured skin programme: bookable only after a consultation.",
    durationMinutes: 75,
    duration: "1 h 15 min",
    price: "£220",
    tag: "Signature",
  },
];

/** The four image cards in the home-page services strip. */
export const HOME_SERVICE_CARDS = [
  {
    num: "01",
    title: "Consultation",
    desc: "Comprehensive skin analysis & 8-month personalised routine",
    badge: "Personalised · Virtual",
    image: "/images/service_consultation.jpg",
  },
  {
    num: "02",
    title: "Facials",
    desc: "Hydroderm, dermaplaning, acne fix & bespoke glow treatments",
    badge: "Glow & Radiance",
    image: "/images/skinana2.jpeg",
  },
  {
    num: "03",
    title: "Chemical Peels",
    desc: "BioRePeel, Total Skin Reset, Cosmelan & glass-skin resurfacing",
    badge: "Advanced Resurfacing",
    image: "/images/service_peels.jpg",
  },
  {
    num: "04",
    title: "Microneedling",
    desc: "Face & neck needling, scar & stretch-mark revision, exosomes",
    badge: "Collagen Induction",
    image: "/images/service_microneedling.webp",
  },
];
