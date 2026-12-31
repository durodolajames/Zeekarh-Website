-- =============================================================================
-- Zeekarh Cosmetics — service FAQs + homepage gallery
-- Run after 0001–0008, in numeric order. Safe to re-run.
--
-- service_faqs: per-treatment questions shown on the public detail page and
--   editable per service in the admin drawer. Public content: everyone reads.
-- gallery_items: the homepage photo collage. The owner manages entries in
--   the admin (paths under /images/, e.g. /images/skinana.jpg); the homepage
--   uses ACTIVE entries in sort order, falling back to the built-in collage
--   while fewer than four are active.
-- =============================================================================

create table if not exists public.service_faqs (
  id         uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  question   text not null,
  answer     text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery_items (
  id         uuid primary key default gen_random_uuid(),
  image_url  text not null,
  alt        text,
  is_active  boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.service_faqs enable row level security;
alter table public.gallery_items  enable row level security;

-- Public read (these are website content); writes only for the admin role.
drop policy if exists service_faqs_read on public.service_faqs;
create policy service_faqs_read on public.service_faqs for select using (true);
drop policy if exists service_faqs_admin on public.service_faqs;
create policy service_faqs_admin on public.service_faqs
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists gallery_read on public.gallery_items;
create policy gallery_read on public.gallery_items
  for select using (is_active or public.is_admin());
drop policy if exists gallery_admin on public.gallery_items;
create policy gallery_admin on public.gallery_items
  using (public.is_admin()) with check (public.is_admin());

grant select on public.service_faqs, public.gallery_items to anon, authenticated;
grant insert, update, delete on public.service_faqs, public.gallery_items to authenticated;
grant select, insert, update, delete on public.service_faqs, public.gallery_items to service_role;

create index if not exists service_faqs_service_idx on public.service_faqs (service_id, sort_order);
create index if not exists gallery_items_active_idx on public.gallery_items (is_active, sort_order);
