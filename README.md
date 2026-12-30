# Zeekarh Cosmetics

Marketing site for Zeekarh Cosmetics, an aesthetic clinic in Leeds. Built with
Next.js 16 (App Router) and TypeScript. Every public page is statically generated
at build time; the Supabase and Stripe integrations for the booking platform are
wired in but not used by the public site yet.

## Getting Started

Requires Node 20.9 or newer.

### 1. Install dependencies
```bash
npm install
```

### 2. Environment variables (optional for the public site)
```bash
cp .env.example .env.local
```
The public site runs with no variables set. `NEXT_PUBLIC_APP_URL` sets the
canonical origin used in metadata, the sitemap and `robots.txt` (it defaults to
the production domain). The Supabase, Stripe and Resend keys are only needed
once the booking and shop features switch on.

### 3. Run the dev server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for production
```bash
npm run build      # static generation of every route into .next/
npm run start      # serve that build locally
npm run lint       # ESLint
npm run typecheck  # TypeScript, no emit
npm run test:db    # runs the Supabase schema in an in-memory PostgreSQL and checks its guards
```

Deploy the repository to Vercel (the `next build` output is detected
automatically). There is nothing to commit from a build: `.next/` is ignored.

## Routes

| Route | Source | Notes |
| --- | --- | --- |
| `/` | `src/app/(site)/page.tsx` | Home: all ten sections |
| `/about` | `src/app/(site)/about/page.tsx` | |
| `/services` | `src/app/(site)/services/page.tsx` | Filterable list from `src/data/services.ts` |
| `/blog` | `src/app/(site)/blog/page.tsx` | |
| `/blog/[slug]` | `src/app/(site)/blog/[slug]/page.tsx` | One static page per markdown post |
| `/contact` | `src/app/(site)/contact/page.tsx` | |
| `/privacy`, `/terms` | `src/app/(site)/privacy`, `terms` | Share `EditorialShell` |
| any unknown URL | `src/app/(site)/not-found.tsx` | Branded 404 inside the site layout |
| `/sitemap.xml`, `/robots.txt` | `src/app/sitemap.ts`, `src/app/robots.ts` | Generated from the posts and routes |

## File Structure

```
zeekarh/
├── public/                 ← static assets (images, videos, favicon)
├── src/
│   ├── app/                ← routes (App Router); (site) group shares Nav/Footer/loader
│   ├── components/         ← one folder per page area, CSS file next to the component
│   ├── content/blog/       ← markdown blog posts
│   ├── data/               ← owner-editable content: site, services, home, faqs
│   └── lib/                ← posts loader, JSON-LD schemas, Supabase clients
├── supabase/
│   ├── migrations/        ← SQL schema files for the booking platform (run in the Supabase SQL editor)
│   └── tests/             ← npm run test:db — executes those files in an in-memory PostgreSQL
├── next.config.ts
├── package.json
└── tsconfig.json
```

Styling is plain CSS, one file per component, using the class names the site
has always had. Global rules (fonts, page background, reduced-motion) live in
`src/app/globals.css`. Fonts are loaded with `next/font` and exposed as the CSS
variables `--font-playfair` and `--font-montserrat`.

## Editing Content

Most day-to-day edits are data-only:

- **Contact details, opening hours, social links, Fresha link**: `src/data/site.ts`
- **Treatments, durations, prices**: `src/data/services.ts` (also feeds the
  home-page services strip)
- **Stats, testimonials, consultation copy**: `src/data/home.ts`
- **FAQs**: `src/data/faqs.ts`

## Adding your photos

To replace the gradient placeholders on the home page with real photos, edit
`src/components/home/ScatteredPhotos.tsx` and use `next/image` inside a
`scatter-photo-inner` box:

```tsx
// Before (gradient placeholder):
<div className="scatter-photo-bg" style={{ background: "linear-gradient(...)" }} />

// After (your real photo):
<Image
  src="/images/your-photo.jpg"
  alt="Description"
  fill
  sizes="(max-width: 768px) 60vw, 33vw"
  style={{ objectFit: "cover" }}
/>
```

Place your images in the `public/images/` folder and reference them as
`/images/filename.jpg`. `public/videos/video.webm` is 19 MB and should be compressed before launch.

## Adding Blog Posts (Markdown)

Create a new file in `src/content/blog/` using a URL-safe filename. The filename becomes the post slug.

Example:

- `src/content/blog/my-new-post.md` -> `/blog/my-new-post`

Use this template:

```md
---
title: Your blog title
category: Education
date: July 2026
publishedAt: 2026-07-26
readMinutes: 5
excerpt: One short summary sentence for previews and SEO.
---
First paragraph of the post.

Second paragraph of the post.
```

Notes:

- Keep a blank line between paragraphs.
- The frontmatter is real YAML. **Wrap `title` in double quotes whenever it contains a colon** (`title: "Post-Peel Aftercare: What To Do"`) or the build fails parsing the file.
- `publishedAt` should use `YYYY-MM-DD` for proper sorting and structured data.
- `excerpt` is used in blog cards and metadata.
- Headings (`##`), bullet and numbered lists, bold/italic and images
  (`![Alt text](/images/file.jpg)`) all render on the post page.
- After adding a post, run `npm run build` to verify everything compiles. The post
  is picked up automatically by the blog list, the sitemap and its static page.

## SEO

Metadata, canonical URLs, Open Graph tags and JSON-LD (business, FAQ, article,
breadcrumb) are generated from the page files; there are no static meta files to
edit. `sitemap.xml` and `robots.txt` are produced by `src/app/sitemap.ts` and
`src/app/robots.ts` from the real list of routes and posts.

Before submitting to search engines:

1. Set `NEXT_PUBLIC_APP_URL` to `https://www.zeekarhcosmetics.com` in the
   production environment.
2. Google Search Console: add the property, verify ownership (DNS is recommended),
   then submit `https://www.zeekarhcosmetics.com/sitemap.xml` under **Sitemaps**.
3. Bing Webmaster Tools: add the site, verify, submit the same sitemap URL.
4. In Search Console, use URL Inspection on the homepage and key pages, then
   **Request Indexing**.

Quick check after deploy: `/robots.txt` and `/sitemap.xml` load and list the
production domain.

## Booking Platform (in progress)

The public-site port is on the `medspa-build` branch; the `/admin` and `/api`
routes for bookings and the shop are the next phase. The database schema is kept
as SQL files in `supabase/migrations/` — run them all, in numeric order:
`0001_schema.sql` (tables, row-level security, the double-booking guard),
`0002_seed.sql` (settings, the service catalogue and opening hours),
`0003_grants.sql` (API role grants), `0004_availability.sql` (the slot
engine), `0005_clients_integrity.sql` (phone normalisation + E.164 check) and
`0006_merge_clients.sql` (the owner's client-merge tool). The seed mirrors
the clinic's live Fresha booking menu — all 20 treatments with their
published prices and per-session durations (transcribed 2026-12-30; Fresha
stays the source of truth until the in-house booking wizard replaces it). All
files are idempotent; run them once each, in order, in the SQL editor of
the Supabase London project (no Supabase CLI needed). The header of the seed
file lists the one-time steps to create the owner login. `npm run test:db` runs the same files in an in-memory PostgreSQL
and verifies the security rules and booking guards; run it after any schema
change. The service-role key is server-only and never prefixed with
`NEXT_PUBLIC_`.
