"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimBlock } from "@/components/motion/AnimBlock";
import type { PostMeta } from "@/lib/posts";
import "@/components/blog/blog.css";

/**
 * Journal hero with category pills + the post list. One client component
 * because the pill state drives which cards show; all posts are in the
 * server-rendered HTML, so the filter is purely presentational for crawlers.
 */
export function BlogExplorer({ posts, categories }: { posts: PostMeta[]; categories: string[] }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const visiblePosts = activeCategory === "All" ? posts : posts.filter((post) => post.category === activeCategory);

  return (
    <>
      <section className="blog-hero">
        <div
          className="hero-bg-circle"
          style={{ width: 400, height: 400, right: -120, top: -100, position: "absolute", zIndex: 0 }}
        />
        <div className="blog-hero-inner">
          <AnimBlock>
            <p className="blog-hero-eyebrow">Zeekarh Journal</p>
          </AnimBlock>
          <AnimBlock delay="d1">
            <h1 className="blog-hero-title">Skincare insights you can actually use.</h1>
          </AnimBlock>
          <AnimBlock delay="d2">
            <p className="blog-hero-copy">
              Short, practical guidance on routines, acne care, treatment prep, and aftercare. Updated regularly by
              Zeekarh Cosmetics.
            </p>
          </AnimBlock>
          <div className="blog-filter-row" role="group" aria-label="Filter articles by category">
            {["All", ...categories].map((category) => (
              <button
                key={category}
                type="button"
                className={`blog-filter-btn${activeCategory === category ? " active" : ""}`}
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="blog-list-section">
        <div className="blog-list-inner">
          {visiblePosts.length === 0 ? (
            <div className="blog-empty">No posts in this category yet. Please check back shortly.</div>
          ) : (
            visiblePosts.map((post, index) => (
              <AnimBlock key={post.slug} delay={`d${(index % 4) + 1}` as "d1" | "d2" | "d3" | "d4"}>
                <article className="blog-card">
                  <div className="blog-meta">
                    <span className="blog-chip">{post.category}</span>
                    <span className="blog-date">
                      {post.date} · {post.readMinutes} min read
                    </span>
                  </div>
                  <h2 className="blog-title">
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </h2>
                  <p className="blog-excerpt">{post.excerpt}</p>
                  <Link className="blog-expand" href={`/blog/${post.slug}`} aria-label={`Read article: ${post.title}`}>
                    Read article
                  </Link>
                </article>
              </AnimBlock>
            ))
          )}
        </div>
      </section>
    </>
  );
}
