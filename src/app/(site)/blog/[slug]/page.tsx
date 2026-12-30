import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnimBlock } from "@/components/motion/AnimBlock";
import { PostBody } from "@/components/blog/PostBody";
import { ShareLinks } from "@/components/blog/ShareLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPosts, getPost } from "@/lib/posts";
import { blogPostingSchema, breadcrumbSchema } from "@/lib/schema";
import "@/components/blog/blog.css";

// Every post is generated at build time from src/content/blog/*.md; an
// unknown slug is a 404, never a per-request filesystem lookup.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: { absolute: `${post.title} | Zeekarh Cosmetics Blog` },
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt || undefined,
      section: post.category,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const path = `/blog/${post.slug}`;

  return (
    <>
      <JsonLd data={blogPostingSchema(post)} />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path },
        ])}
      />

      <section className="blog-hero">
        <div
          className="hero-bg-circle"
          style={{ width: 400, height: 400, right: -120, top: -100, position: "absolute", zIndex: 0 }}
        />
        <div className="blog-hero-inner">
          <AnimBlock>
            <p className="blog-hero-eyebrow">
              <Link href="/blog">Zeekarh Journal</Link>
              <span className="blog-hero-sep">·</span>
              {post.category}
            </p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h1 className="blog-hero-title">{post.title}</h1>
          </AnimBlock>
          <AnimBlock delay="d2">
            <p className="blog-post-meta">
              {post.date} · {post.readMinutes} min read
            </p>
          </AnimBlock>
          <AnimBlock delay="d3">
            <p className="blog-hero-copy">{post.excerpt}</p>
          </AnimBlock>
        </div>
      </section>

      <section className="blog-list-section">
        <div className="blog-list-inner">
          <article className="blog-card">
            <div className="blog-details blog-article">
              <PostBody content={post.content} />
            </div>
            <div className="blog-share-row blog-article-share">
              <ShareLinks title={post.title} path={path} />
            </div>
          </article>
          <Link href="/blog" className="blog-expand blog-back-link">
            ← Back to all articles
          </Link>
        </div>
      </section>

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
