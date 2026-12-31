import type { Metadata } from "next";
import "@/components/home/home.css";
import { Hero } from "@/components/home/Hero";
import { BrandMarquee } from "@/components/home/BrandMarquee";
import { AboutStrip } from "@/components/home/AboutStrip";
import { ScatteredPhotos } from "@/components/home/ScatteredPhotos";
import { MeetAesthetician } from "@/components/home/MeetAesthetician";
import { ScrollFillText } from "@/components/motion/ScrollFillText";
import { ServicesStrip } from "@/components/home/ServicesStrip";
import { ConsultationStrip } from "@/components/home/ConsultationStrip";
import { Testimonials } from "@/components/home/Testimonials";
import { Faq } from "@/components/home/Faq";
import { FAQS } from "@/data/faqs";
import { faqSchema } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";

// Home page title/description come from the root layout's metadata defaults.
// ISR: the testimonials section is database-driven, so owner edits in the
// admin appear here within five minutes.
export const revalidate = 300;
export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { title: "Zeekarh Cosmetics | Aesthetic Clinic in Leeds", url: "/" },
  twitter: { title: "Zeekarh Cosmetics | Aesthetic Clinic in Leeds" },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={faqSchema(FAQS)} />
      <Hero />
      <BrandMarquee />
      <AboutStrip />
      <ScatteredPhotos />
      <MeetAesthetician />
      <ScrollFillText />
      <ServicesStrip />
      <ConsultationStrip />
      <Testimonials />
      <Faq />
    </>
  );
}
