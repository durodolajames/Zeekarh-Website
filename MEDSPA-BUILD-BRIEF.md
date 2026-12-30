# Zeekarh → Med-Spa Platform: Build Brief

Handoff document for any AI session attached to this folder. Read it before
planning. It describes how to evolve this existing React/Vite site into a
robust, booking-capable med-spa platform modeled on a proven production
reference app.

## What exists here today (audited 2026-12-29)
- **Zeekarh Cosmetics** — React 18 + Vite SPA, GSAP animations, markdown blog
  (`src/content/blog/*.md`, skincare topics), single `src/App.jsx`, deployed on
  Vercel as a static SPA (`vercel.json` rewrites everything to index.html).
- No router, no backend, no database, no auth, no payments, no admin.
- Git repo with history; package.json is minimal (react, react-dom, gsap).

## Target: what "robust like the reference app" means
The reference app (a live booking platform at `C:\Users\James\homemade-piercings`
— attach that folder as a second workspace if you want to consult its patterns)
has: a services catalogue with deposit-secured booking wizard (services →
date/time availability → details → deposit payment → confirmation with
reference code), a shop with cart/checkout/delivery zones/order tracking, an
owner side (day-timeline dashboard, POS checkout, order dispatch, money
view), transactional email/WhatsApp, and admin auth. Frontend + backend is
**Next.js (App Router) + Supabase (Postgres/Auth/Storage)** on Vercel.

## Decision #1 — migrate this site to Next.js (recommended)
A Vite SPA cannot do payment webhooks, server-verified payments, or real SEO
(all content is client-rendered). The move: **Next.js App Router + Supabase**,
porting the existing design/content into components. The GSAP animations and
App.jsx sections become client components; blog posts become static/SSR
pages (good for Google — skincare content is an SEO asset). Keep git history
(`git mv`-style port on a branch, e.g. `medspa-build`). Alternative (stay
Vite + Supabase JS + Vercel functions) is possible but rebuilds Next
infrastructure manually and stays weak on SEO — not recommended for a brand
that needs to be found.

## Phased plan (fastest honest path)
- **Phase 0 — decisions (user):** confirm framework migration; v1 scope
  (bookings + shop recommended — Zeekarh is a cosmetics brand, shop is core);
  Stripe account in TEST MODE now (live keys need the UK entity verified —
  longest lead item); brand assets (logo, colours, treatment/service list
  with prices, hours, location); prescriber status (injectables or skincare
  only?).
- **Phase 1 — platform skeleton:** Next.js port of the existing site (all
  current pages/sections preserved visually); Supabase project in **London
  region**; fresh schema (do NOT copy the reference repo's migrations
  verbatim — they are piercing-specific. Model the same table shapes:
  services (+deposit, duration, buffer, prescription_only, 18+ flags),
  availability_rules, bookings/booking_items/payments, clients (find-or-create
  by phone), products/orders, settings key-value). Admin auth (Supabase Auth,
  single owner role, RLS on everything).
- **Phase 2 — booking + payments:** booking wizard with live availability,
  50%-or-flat deposit, Stripe Checkout Sessions + `checkout.session.completed`
  + refund webhooks (server-verified — never trust the client), confirmation
  page with reference + balance-at-appointment, transactional emails (Resend),
  reschedule/cancel with 24h cutoff.
- **Phase 3 — shop + admin:** product catalogue, cart, checkout (card via
  Stripe; UK delivery or pickup), order tracking page; owner dashboard
  (today's schedule, balances to collect, orders awaiting dispatch, money
  received vs deposits held), POS-lite for walk-ins, export.
- **Phase 4 — UK compliance + launch:** see below; £1 Stripe live test
  end-to-end; solicitor sign-off; ICO registration; SETUP-style handover doc.

## UK compliance constraints (researched Dec 28–29; NOT legal advice)
- Consumer Contracts Regs 2013: express-waiver checkbox for specific-date
  bookings (14-day cancellation right waived); shop: 14-day returns right +
  **unsealed-product hygiene exemption warning** pre-purchase.
- DMCC Act 2024 (Apr 2025): total price shown upfront; genuine reviews only.
- UK GDPR/DPA 2018: treatment/health notes = special-category data (Art. 9),
  explicit consent, ~8-year retention for clinical records, DPIA, cookie
  consent for non-essentials (PECR), **UK representative** (Art. 21 — the
  owner must appoint one if non-UK), ICO registration fee. Supabase London.
- Med-spa layer: **POM advertising ban** — no "Botox" branding or public
  prices for injectables → `prescription_only` flag hides prices and routes to
  a consultation booking; **hard 18+** on injectables (Children Act 2021,
  England); prescriber (GMC/GDC/NMC) must prescribe; CQC only for regulated
  activities, Scotland = Healthcare Improvement Scotland; England licensing
  scheme (Health and Care Act 2022) still awaiting secondary legislation as
  of 2026 — keep licence-number fields per practitioner/service.
- Aftercare/skincare products: UK Cosmetics Regulation (UK Responsible Person
  + SCPN notification for own-brand); claims stay cosmetic (never "prevents
  infection" — medicinal claim, MHRA).
- Not legal advice — the client needs a UK solicitor before launch.

## Working agreements
- Branch `medspa-build`; `main`/production (the existing Zeekarh site) stays
  untouched until the first safe milestone.
- Everything behind auth uses RLS in Supabase; admin is one owner role.
- Form tests use demo data; a simulated payment success is not a real payment.
- Mobile-first (the reference app is 390-wide-first; so is this site's
  audience).

## First task for the new session
1. Audit `src/App.jsx` + blog content; list every section/page the site has.
2. Propose the Next.js port structure (routes, which sections become pages).
3. After user confirms: scaffold, wire Supabase London, then Phase 1 → 2.
