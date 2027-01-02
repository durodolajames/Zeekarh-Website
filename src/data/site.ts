/**
 * Single source of truth for business facts shown across the site.
 * Everything here was hardcoded inside components in the Vite build; Phase 2
 * moves the hours/contact block into the `settings` table so the owner can
 * edit it without a deploy.
 */
export const SITE = {
  name: "Zeekarh Cosmetics",
  url: "https://www.zeekarhcosmetics.com",
  description:
    "Clinical skincare treatments, bespoke facials, and consultations by Zeekarh Cosmetics.",
  email: "info@zeekarhcosmetics.com",
  phoneDisplay: "+44 20 4542 3996",
  phoneHref: "tel:+442045423996",
  twitter: "@zeekarhcosmetics",
  ogImage: "/images/Glow.jpeg",
  ogImageAlt: "Glowing skin treatment result",

  address: {
    line1: "Unit 2 Viaduct Street",
    line2: "Pudsey LS28 6AU",
    line3: "Stanningley, Leeds",
    announcement: "Unit 2 Viaduct Street, Pudsey LS28 6AU, Stanningley, Leeds",
    locality: "Leeds",
    postalCode: "LS28 6AU",
    country: "GB",
    mapsUrl: "https://maps.app.goo.gl/zcZRg7XQmcptAKHL6",
    /** Keyless Google embed for /contact — resolves to the "Zeekarh Cosmetics -
     *  UK" pin (53.804464, -1.6682929). Clicking through opens Google Maps. */
    mapsEmbed:
      "https://maps.google.com/maps?q=Zeekarh+Cosmetics,+Unit+2+Viaduct+Street,+Pudsey+LS28+6AU,+Leeds&z=16&output=embed",
  },

  social: {
    instagram: {
      label: "Instagram",
      href: "https://www.instagram.com/zeekarhcosmetics?igsh=MTI1Y2E1MTFzemxjMg==",
    },
    tiktok: {
      label: "TikTok",
      href: "https://www.tiktok.com/@zeekarhcosmetics?_r=1&_t=ZS-95HpJgzxL3B",
    },
    // NOTE: two different WhatsApp numbers were live on the old site — this
    // one in the shared contact list, the phone number in the footer.
    whatsapp: "https://wa.me/447901714126",
    whatsappFooter: "https://wa.me/442045423996",
  },

  hours: [
    {
      day: "Mon – Fri",
      hours: "6:00 pm – 7:30 pm",
      opens: "18:00",
      closes: "19:30",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    },
    {
      day: "Saturday",
      hours: "12:00 pm – 6:00 pm",
      opens: "12:00",
      closes: "18:00",
      daysOfWeek: ["Saturday"],
    },
    {
      day: "Sunday",
      hours: "1:00 pm – 6:00 pm",
      opens: "13:00",
      closes: "18:00",
      daysOfWeek: ["Sunday"],
    },
  ],

  /** Replaced by the in-house /book wizard in Phase 2. */
  freshaUrl:
    "https://www.fresha.com/book-now/zeekarh-cosmetics-rw9b4t2o/services?lid=2601580&eid=4582419&share=true&pId=2519631",

  developer: {
    name: "James Durodola",
    href: "https://wa.me/2348091394796",
  },
} as const;
