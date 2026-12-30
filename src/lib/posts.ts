import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/**
 * Blog loader. Replaces src/data/blogPosts.js: real YAML frontmatter parsing
 * (gray-matter) and the raw markdown is handed to react-markdown instead of
 * the old "split on blank lines" pseudo-renderer, which only understood
 * `## ` headings and standalone images.
 *
 * Server-only by construction (node:fs). Never import from a "use client"
 * file — pass the serialisable PostMeta to client components as props.
 */

const BLOG_DIR = path.join(process.cwd(), "src", "content", "blog");

export type PostMeta = {
  slug: string;
  title: string;
  category: string;
  /** Human date from frontmatter, e.g. "July 2026". */
  date: string;
  /** ISO date (YYYY-MM-DD) from frontmatter; used for sorting and metadata. */
  publishedAt: string;
  readMinutes: number;
  excerpt: string;
};

export type Post = PostMeta & {
  /** Raw markdown body. */
  content: string;
};

const WORDS_PER_MINUTE = 180;

function slugify(fileName: string) {
  return fileName.replace(/\.md$/i, "");
}

function toIsoDate(value: unknown): string {
  // js-yaml turns unquoted YYYY-MM-DD into a Date; quoted ones stay strings.
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return typeof value === "string" ? value.trim() : "";
}

function toMeta(slug: string, data: Record<string, unknown>, wordCount: number, content: string): PostMeta {
  const parsedMinutes = Number.parseInt(String(data.readMinutes ?? ""), 10);
  const firstParagraph = content.trim().split(/\n\s*\n/)[0]?.trim() ?? "";
  return {
    slug,
    title: typeof data.title === "string" && data.title ? data.title : slug.replace(/-/g, " "),
    category: typeof data.category === "string" && data.category ? data.category : "General",
    date: typeof data.date === "string" ? data.date : "",
    publishedAt: toIsoDate(data.publishedAt),
    readMinutes: Number.isFinite(parsedMinutes)
      ? parsedMinutes
      : Math.max(1, Math.round(wordCount / WORDS_PER_MINUTE)),
    // Fall back to the first paragraph when no excerpt is given (old behaviour).
    excerpt:
      typeof data.excerpt === "string" && data.excerpt.trim() ? data.excerpt.trim() : firstParagraph,
  };
}

function readAll(): Post[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((file) => /\.md$/i.test(file))
    .map((file) => {
      const slug = slugify(file);
      const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
      const { data, content } = matter(raw);
      const wordCount = content.split(/\s+/).filter(Boolean).length;
      return { ...toMeta(slug, data as Record<string, unknown>, wordCount, content), content };
    })
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0));
}

export function getAllPosts(): Post[] {
  return readAll();
}

export function getPostSlugs(): string[] {
  return readAll().map((post) => post.slug);
}

export function getPost(slug: string): Post | undefined {
  return readAll().find((post) => post.slug === slug);
}

/** Categories in the order they appear in the sorted post list (old behaviour). */
export function getCategories(): string[] {
  return [...new Set(readAll().map((post) => post.category))];
}

/** Strip the markdown body: what the list cards and share components need. */
export function toMetaList(posts: Post[]): PostMeta[] {
  return posts.map(({ slug, title, category, date, publishedAt, readMinutes, excerpt }) => ({
    slug,
    title,
    category,
    date,
    publishedAt,
    readMinutes,
    excerpt,
  }));
}
