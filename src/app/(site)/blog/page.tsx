import type { Metadata } from "next";
import Link from "next/link";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { BlogExplorer } from "@/components/blog/BlogExplorer";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPosts, toMetaList } from "@/lib/posts";
import { blogSchema } from "@/lib/schema";
import "@/components/blog/blog.css";

export const metadata: Metadata = {
  title: "Blog",
  description: "Skincare guides, treatment tips, and practical advice from Zeekarh Cosmetics.",
  alternates: { canonical: "/blog" },
  openGraph: { title: "Blog | Zeekarh Cosmetics", url: "/blog" },
};

export default function BlogPage() {
  const posts = getAllPosts();
  // Pill order = order of first appearance in the sorted list (old behaviour).
  const categories = [...new Set(posts.map((post) => post.category))];

  return (
    <>
      <JsonLd data={blogSchema(toMetaList(posts))} />
      <BlogExplorer posts={toMetaList(posts)} categories={categories} />

      <section className="blog-cta">
        <AnimBlock>
          <p className="blog-cta-eyebrow">Need personal advice?</p>
        </AnimBlock>
        <AnimBlock delay="d1">
          <h2 className="blog-cta-title">Get a routine built for your skin.</h2>
        </AnimBlock>
        <AnimBlock delay="d2">
          <p className="blog-cta-copy">
            Our consultations turn general skincare advice into a structured plan tailored to your concerns,
            lifestyle, and budget.
          </p>
        </AnimBlock>
        <AnimBlock delay="d3">
          <Link className="blog-cta-btn" href="/contact">
            <span className="blog-cta-btn-mark">✦</span>
            Book a consultation
            <span className="blog-cta-btn-mark">✦</span>
          </Link>
        </AnimBlock>
      </section>
    </>
  );
}
