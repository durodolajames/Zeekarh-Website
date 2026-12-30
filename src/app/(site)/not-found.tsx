import { EditorialParagraph, EditorialShell } from "@/components/legal/EditorialShell";
import { GoBackButton } from "@/components/legal/GoBackButton";

export default function NotFound() {
  return (
    <EditorialShell
      eyebrow="Page not found"
      title="This page slipped out of reach."
      intro="The link may be outdated, the address may be incorrect, or the page may have moved."
      secondaryCta={<GoBackButton label="Go back" className="editorial-btn ghost" />}
      cta={{ label: "Return home", href: "/" }}
    >
      <EditorialParagraph>
        <strong>404.</strong> The page you requested is not available right now. Use the main navigation or head
        back to the homepage to continue browsing Zeekarh Cosmetics.
      </EditorialParagraph>
    </EditorialShell>
  );
}
