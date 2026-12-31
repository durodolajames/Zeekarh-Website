-- =============================================================================
-- Zeekarh Cosmetics — testimonials + admin write grants
-- Run after 0001–0006, in numeric order. Safe to re-run.
--
-- 1. Testimonials table: the homepage "Client love" section reads PUBLISHED
--    rows; the owner adds real reviews (e.g. from Google) in the admin and
--    publishes them. Seeded rows from the old placeholder list start
--    UNPUBLISHED — nothing fake goes live.
-- 2. Admin-write grants: the owner dashboard mutates data with the OWNER'S
--    OWN SESSION (authenticated role) so RLS admin policies gate every
--    change. Those tables were missing INSERT/UPDATE/DELETE grants for
--    authenticated — added here, otherwise every admin save fails with
--    "permission denied" before RLS is ever consulted.
-- =============================================================================

create table if not exists public.testimonials (
  id            uuid primary key default gen_random_uuid(),
  client_name   text not null,
  city          text,
  quote         text not null,
  source        text,                          -- e.g. 'Google review'
  is_published  boolean not null default false,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);

alter table public.testimonials enable row level security;

drop policy if exists testimonials_read on public.testimonials;
create policy testimonials_read on public.testimonials
  for select using (is_published or public.is_admin());

drop policy if exists testimonials_admin on public.testimonials;
create policy testimonials_admin on public.testimonials
  using (public.is_admin()) with check (public.is_admin());

grant select on public.testimonials to anon, authenticated;
grant select, insert, update, delete on public.testimonials to service_role;

-- ─── Admin-write grants for the owner dashboard ─────────────────────────────
-- The dashboard mutates with the owner's own authenticated session, so the
-- authenticated role needs write grants on everything it manages. RLS admin
-- policies (0001) keep every other signed-in user read-only.

grant insert, update, delete on
  public.bookings,
  public.clients,
  public.payments,
  public.services,
  public.booking_items,
  public.service_categories,
  public.business_settings,
  public.blocked_slots,
  public.availability_rules,
  public.testimonials
to authenticated;

-- Sequences: none in use (all primary keys are uuid), nothing to grant.

-- Seed the three old placeholder testimonials UNPUBLISHED: the homepage
-- section stays hidden until the owner replaces them with genuine reviews
-- (DMCC: only real reviews may be shown) and publishes them in the admin.
insert into public.testimonials (client_name, city, quote, is_published, sort_order) values
  ('Sarah M.', 'London', 'My skin has never looked better. The consultation was thorough and the personalized routine actually works.', false, 1),
  ('Amanda K.', 'New York', 'Finally found a skincare expert who listens. The virtual consultation was so convenient and the results speak for themselves.', false, 2),
  ('Chioma O.', 'Lagos', 'Professional, luxurious, and effective. Zeekarh Cosmetics has become an essential part of my self-care routine.', false, 3)
on conflict do nothing;
