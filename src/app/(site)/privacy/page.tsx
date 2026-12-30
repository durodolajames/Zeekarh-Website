import type { Metadata } from "next";
import { EditorialParagraph, EditorialShell } from "@/components/legal/EditorialShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Read how Zeekarh Cosmetics handles your personal information and booking data.",
  alternates: { canonical: "/privacy" },
};

/**
 * TODO (Phase 4 — solicitor-reviewed rewrite): this copy predates the booking
 * platform. It must cover special-category (health) data under UK GDPR Art. 9
 * and explicit consent, the ~8-year clinical-record retention, the UK
 * representative (Art. 21) if the owner is non-UK, processors (Supabase,
 * Stripe, Resend) and the PECR cookie-consent basis.
 */
export default function PrivacyPolicyPage() {
  return (
    <EditorialShell
      eyebrow="Your information"
      title="Privacy, handled with care."
      intro="Your trust matters. We only collect what is necessary to manage bookings, respond to enquiries, and deliver a smooth consultation experience."
      cta={{ label: "Book a consultation", href: "/contact" }}
    >
      <EditorialParagraph>
        <strong>What we collect.</strong> Information you submit through the website, including your name, email
        address, skin concerns, and any message you provide, is used only to process your enquiry and coordinate your
        consultation.
      </EditorialParagraph>
      <EditorialParagraph delay="d1">
        <strong>How we use it.</strong> We use your details to contact you, confirm bookings, prepare for your
        session, and improve how we communicate with clients. We do not sell your data or share it for unrelated
        marketing.
      </EditorialParagraph>
      <EditorialParagraph delay="d2">
        <strong>Third-party services.</strong> We may rely on trusted scheduling, communication, payment, or analytics
        providers when needed. Where those tools are used, they operate under their own security and privacy
        obligations.
      </EditorialParagraph>
      <EditorialParagraph delay="d3">
        <strong>Your choices.</strong> You may request access to, correction of, or deletion of your information by
        contacting Zeekarh Cosmetics directly. Continued use of the website means you accept the current version of
        this policy.
      </EditorialParagraph>
    </EditorialShell>
  );
}
