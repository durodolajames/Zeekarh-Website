import type { Metadata } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";
import { SITE } from "@/data/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { businessSchema } from "@/lib/schema";

// Self-hosted by next/font: no request to Google at page-load time (the old
// build pulled Google Fonts via a render-blocking @import). Both faces are
// variable fonts, so no weight list is needed.
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Zeekarh Cosmetics | Aesthetic Clinic in Leeds",
    template: "%s | Zeekarh Cosmetics",
  },
  description: SITE.description,
  icons: { icon: "/favicon.svg", apple: "/favicon.svg" },
  // Same directives the old <meta name="robots"> tag carried.
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    url: "/",
    title: SITE.name,
    description: SITE.description,
    images: [{ url: SITE.ogImage, alt: SITE.ogImageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    site: SITE.twitter,
    title: SITE.name,
    description: SITE.description,
    images: [SITE.ogImage],
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior lets Next pause smooth-scrolling during its
    // scroll-to-top on navigation; without it every route change animates up.
    <html
      lang="en-GB"
      data-scroll-behavior="smooth"
      className={`${playfair.variable} ${montserrat.variable}`}
    >
      <body>
        {children}
        <JsonLd data={businessSchema()} />
      </body>
    </html>
  );
}
