import type { PostMeta } from "@/lib/posts";
import { SITE } from "@/data/site";
import type { Faq } from "@/data/faqs";

/** Structured-data builders. Each returns a plain JSON-LD object. */

export function businessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: SITE.name,
    url: `${SITE.url}/`,
    telephone: SITE.phoneDisplay,
    email: SITE.email,
    image: `${SITE.url}${SITE.ogImage}`,
    description: SITE.description,
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.line1,
      addressLocality: SITE.address.locality,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.country,
    },
    openingHoursSpecification: SITE.hours.map((row) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: row.daysOfWeek,
      opens: row.opens,
      closes: row.closes,
    })),
    sameAs: [SITE.social.instagram.href, SITE.social.tiktok.href, SITE.social.whatsapp],
  };
}

export function faqSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function blogSchema(posts: PostMeta[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Zeekarh Journal",
    description:
      "Skincare guides, treatment tips, and practical advice from Zeekarh Cosmetics.",
    url: `${SITE.url}/blog`,
    inLanguage: "en-GB",
    blogPost: posts.map(blogPostingSchema),
  };
}

export function blogPostingSchema(post: PostMeta) {
  return {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    url: `${SITE.url}/blog/${post.slug}`,
    datePublished: post.publishedAt || undefined,
    articleSection: post.category,
    inLanguage: "en-GB",
    isPartOf: { "@type": "Blog", name: "Zeekarh Journal", url: `${SITE.url}/blog` },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE.url}${item.path}`,
    })),
  };
}
