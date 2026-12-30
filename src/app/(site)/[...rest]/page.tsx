import { notFound } from "next/navigation";

/**
 * Catch-all so unmatched URLs render INSIDE the (site) layout — with the
 * nav and footer, like the old SPA's 404 did. A root-level not-found.tsx
 * would render bare, outside any layout.
 */
export default function CatchAllPage() {
  notFound();
}
