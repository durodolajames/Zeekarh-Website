import type { Metadata } from "next";
import { EditorialParagraph, EditorialShell } from "@/components/legal/EditorialShell";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Review booking terms, consultation policies, and treatment conditions at Zeekarh Cosmetics.",
  alternates: { canonical: "/terms" },
};

/**
 * TODO (Phase 4 — solicitor-reviewed rewrite): add the deposit terms, the
 * 24-hour reschedule/cancel cutoff and refunds, and the Consumer Contracts
 * Regs 2013 express waiver for specific-date bookings (14-day cancellation
 * right), plus the shop's 14-day returns and unsealed-product hygiene notice.
 */
export default function TermsPage() {
  return (
    <EditorialShell
      eyebrow="Before you book"
      title="Clear terms, thoughtful service."
      intro="Every appointment is shaped around safety, suitability, and personalised care. These terms set expectations for bookings, consultations, and treatment planning."
      cta={{ label: "Contact us", href: "/contact" }}
    >
      <EditorialParagraph>
        <strong>Appointments and fees.</strong> Services are offered by appointment only. Consultation fees are
        non-refundable unless stated otherwise, and treatment recommendations are always based on the information you
        provide and your practitioner&rsquo;s professional assessment.
      </EditorialParagraph>
      <EditorialParagraph delay="d1">
        <strong>Your responsibilities.</strong> You are responsible for sharing accurate medical history, current
        skincare use, allergies, and any other information that may affect treatment suitability or aftercare
        guidance.
      </EditorialParagraph>
      <EditorialParagraph delay="d2">
        <strong>Results and outcomes.</strong> Skincare results vary from person to person. No specific outcome can
        be guaranteed, even when following a treatment plan or product routine consistently.
      </EditorialParagraph>
      <EditorialParagraph delay="d3">
        <strong>Cancellations and updates.</strong> Missed appointments or late cancellations may incur a fee where
        applicable. By using this website or booking a service, you agree to the current terms, which may be updated
        from time to time.
      </EditorialParagraph>
    </EditorialShell>
  );
}
