# Booking wizard redesign — implementation brief (for the implementation session)

Implement the approved booking wizard design into the live Zeekarh site. The prototype is the
design source of truth; this brief maps it onto the real app. Work in `E:\Porfolio-Website\zeekarh`
on branch `medspa-build`. Do not deploy, and do not touch Stripe config or DB schema without
asking — implementation only, ending at "verified on the dev server, ready to deploy".

## Design source of truth

- `prototypes/zeekarh-booking-wizard.html` — **the approved design** (3 steps + confirmation;
  the owner reviewed and approved it on 2027-01-01: "the booking wizard is alright — i like it").
- Ignore `prototypes/zeekarh-booking-wizard-v2.html` — it was built against a misunderstood
  brief (public-wizard redesign) and is shelved, superseded by the approval above.
- The prototypes are standalone HTML with the real catalogue and demo diary data (labelled as
  demo in-page). Open via a local http server (in-app browsers can't open `file:` URLs).

## Files

| File | Action |
|---|---|
| `src/components/booking/BookingWizard.tsx` | main rewrite of presentation + state (keep the existing state machine, deep-link `?service=` handling, and slot re-verify on Continue) |
| `src/components/booking/booking.css` | restyle to the prototype's token system (below) |
| `src/components/booking/CategoryPillBar.tsx` | NEW — the scrolling pill row + round "all categories" button + dropdown (port from `C:\Users\James\homemade-piercings\src\components\public\CategoryPillBar.tsx`, restyled to Zeekarh tokens, plain CSS class names — that repo uses Tailwind, this one does not) |
| `src/app/(site)/book/page.tsx` | hero stays; only touch if the prototype changes it |
| `src/components/booking/ManageBooking.tsx`, `/book/confirmed` | out of scope — confirmation screen must keep linking to `/book/manage` (reference + phone lookup) |

No new npm dependencies. Icons are inline SVG (monoline, `currentColor`). Fonts already load via
`next/font` in `src/app/layout.tsx` (`--font-playfair`, `--font-montserrat`) — use the CSS
variables, never link Google Fonts.

## Real API contracts (already live — do not change)

- `GET /api/availability?service=<slug>` → `{ days: [{ date: "YYYY-MM-DD", slots: string[] }] }`
  (14 days; slot strings parse as ISO datetimes; display in `Europe/London`, `en-GB`, 12-hour).
- `POST /api/bookings` body `{ service, slot, name, phone, email, notes, agreePolicy }` →
  `201 { reference, title, when, pricePence, depositPence, holdMinutes, checkoutUrl }` or
  `{ error, code }` with `code: "SLOT_TAKEN" | "SLOT_INVALID"` (bounce back to the calendar step).
- Catalogue: `SERVICES` in `src/data/services.ts` (20 services, 6 categories — names, durations,
  prices are real; `SERVICE_FILTERS` fixes pill order; "From £X" prices must render as-is).
- Deposit shown on the submit CTA is a cosmetic half-price estimate (prototype's
  `depositOf()`); the exact `depositPence` comes back from the API and drives the confirmation
  screen. The hold countdown uses the API's `holdMinutes`, not a hardcoded 15.

## Design system (from the prototypes)

Tokens (as CSS custom properties on `:root` of booking.css scope):

```
--ink #1a2e1c; --cream #F5DEC8; --paper #fffdf8; --page #faf5ea;
--accent #3D7A45; --accent-deep #2f6137; --accent-soft rgba(61,122,69,.07);
--line rgba(26,46,28,.12); --line-soft rgba(26,46,28,.07);
--label #526552; --body-c #3c4a3d; --muted-c #4a5c4b;
--error #8a3b2e; --error-soft rgba(138,59,46,.07);
--font-display var(--font-playfair); --font-body var(--font-montserrat);
--radius-card 18px; --radius-row 14px; --radius-pill 100px;
--t-fast .2s; --t-pane .28s;
```

Hard rules (non-negotiable, they are what the audit checks):

- No text under 12px (14px+ running text); WCAG 2.2 AA contrast (hero eyebrow/sub at
  `rgba(245,222,200,.68/.72)` on `#1a2e1c` passes — keep those alphas).
- 44px+ touch targets on primary actions; `:focus-visible` outline everywhere
  (`2px solid var(--accent)`, offset 2).
- Motion only on state changes: pane `paneIn` fade/slide 0.28s, progress + hold bars animate
  `transform: scaleX` (never width), pill row reveal uses `scrollIntoView({ inline: "center" })`
  smooth (auto under reduced motion). `@media (prefers-reduced-motion: reduce)` kills durations.
- `aria-pressed` on pills/days/slots, `aria-expanded` on the round button, `aria-current="step"`
  on the active step, `role="status"` on confirmation, errors as `role="alert"` with
  `aria-invalid` + `aria-describedby`, focus moves to the first invalid field.

Screen mechanics to reproduce exactly (they are signed off):

1. **Treatment** — "New here?" consultation banner (selects New Client Consultation &
   Treatment), then CategoryPillBar (one-line scroll, hidden scrollbar, snap; round 36px button
   on a right-edge gradient fade; dropdown lists every filter with an active tick; closes on
   pick / Escape (focus returns to the button) / outside pointerdown; picking scrolls the pill
   fully into view), then the grouped catalogue.
2. **Calendar** (v1 name "Date & time"; v2 renames to **Calendar** and replaces chips with a
   real two-week grid — port whichever prototype is newest) — dark "Next opening — Take it"
   banner (first open day + first slot, jumps straight to details), sold-out days hidden,
   "2 left / last one" tags only when a day genuinely has ≤2 slots, Continue names the chosen
   time. Keep the existing re-verify-on-Continue behaviour (`loadAvailability` before step 3;
   `slotGone` computed at step 3 with the takeover warning).
3. **Details** — two-column grid (form + sticky `--accent-soft` summary rail; rail first on
   mobile), inline validation (name ≥2 chars, phone ≥7 digits, email regex) before the POST,
   safety-check fieldset, agreement checkbox gating the submit button.
4. **Confirmation** — reference, summary rows, pay CTA = `checkoutUrl` anchor
   ("Pay £X deposit now"), live mm:ss countdown from `holdMinutes` with scaleX drain bar,
   "Book another treatment" full reset, `/book/manage` link.

## Live pricing (added 2027-01-01 — wire this into the rewrite)

`src/lib/public-catalog.ts` (`getPublicServices()`) now serves the catalogue from the services
table — the same rows the owner edits in the admin — merged with static display metadata
(images, "From £" prefixes). `/services`, `/services/[slug]` already consume it (`revalidate = 0`).
The wizard must too:

- `src/app/(site)/book/page.tsx`: `const services = await getPublicServices();` then
  `<BookingWizard presetService={service} services={services} />`.
- `BookingWizard` accepts an optional `services?: Service[]` prop and uses it in place of the
  static `SERVICES` import (categories, rows, lookup, preset validation). The static import
  stays as the fallback so the component still works without the prop.
- The deposit shown on the CTA is still a cosmetic estimate — make it decimal-safe
  (`/£(\d+(?:\.\d+)?)/`, half, 2dp when needed); the API's `depositPence` remains the exact
  figure on confirmation. Checkout amounts already come from the DB (`lib/booking.ts`).

## Open decision (default chosen, flag if the owner objects)

The prototype's safety-check checkboxes (pregnant/breastfeeding, isotretinoin, recent actives)
have no API fields. Default: serialize ticked answers into the existing `notes` payload (e.g.
append "Safety: pregnant; actives" + the free-text) so no schema/DB change is needed. Structured
columns only if the owner asks.

## Environment quirks

- Next 16 + eslint: the `react-hooks/exhaustive-deps` rule bites — the wizard already carries
  one intentional disable for the deep-link effect; keep such disables narrow and commented.
- A stray `next start` may already hold port 3000 — kill it or use another port for the dev
  server.
- No local Postgres/Docker: the live DB is Supabase (keys in `.env.local`). Availability and
  booking APIs hit it already; don't run migrations.
- Verify at 390, 768 and 1440 widths, click every control (filter pills, round button + menu,
  day/slot pick, Take it, validation failure + success, countdown, manage link), confirm a hold
  is created against the live API and then cancel it via /book/manage so no test holds linger.
- Finish with `npm run build` (or `npm run lint`) clean. Stop there — deploy is a separate,
  explicitly approved step.
