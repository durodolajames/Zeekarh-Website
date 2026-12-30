-- =============================================================================
-- Zeekarh Cosmetics — booking platform schema (Supabase, London region)
-- Run all supabase/migrations/*.sql files in numeric order in the Supabase SQL
-- editor. Every statement is idempotent, so re-running any file is safe.
--
-- Table shapes follow the reference booking app; names are UK-specific
-- (integer pence, Stripe, Europe/London). Deliberately left out of V1: staff,
-- locations, resources, deliveries/riders, register/POS events, WhatsApp log.
--
-- Access model
--   Public (anon key) : reads active services, shop products and a whitelist of
--                       business_settings keys. Nothing else — no policies exist
--                       for anon on any other table, so access is denied.
--   Owner (Supabase Auth, profiles.role = 'admin'): full access via RLS.
--                       There is exactly one owner; clients do not log in.
--   Server only        : the service-role key (route handlers, Stripe webhook)
--                       creates bookings/clients/orders after validating them
--                       server-side. It bypasses RLS and never reaches the browser.
-- =============================================================================

-- ─── Types ───────────────────────────────────────────────────────────────────

do $$ begin create type public.user_role as enum ('client', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin create type public.booking_status as enum (
  'pending_payment', 'confirmed', 'in_progress', 'completed',
  'cancelled', 'no_show', 'rescheduled');
exception when duplicate_object then null; end $$;

do $$ begin create type public.payment_status as enum (
  'pending', 'success', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin create type public.booking_payment_status as enum (
  'unpaid', 'deposit_paid', 'paid_in_full', 'refunded');
exception when duplicate_object then null; end $$;

-- ─── Helpers ────────────────────────────────────────────────────────────────

-- timestamptz + interval is only STABLE (months and days depend on the session
-- time zone), which Postgres refuses inside a generated column. Minutes are
-- absolute time, so this wrapper is declared IMMUTABLE for occupied_from/until.
create or replace function public.plus_minutes(ts timestamptz, mins integer)
returns timestamptz
language sql immutable
as $$
  select ts + (mins * interval '1 minute');
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ─── Tables ─────────────────────────────────────────────────────────────────

-- One row per Supabase Auth user. Public sign-ups should stay disabled
-- (Authentication → Sign-up Providers); the owner is created from the dashboard.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default 'New User',
  phone       text,
  role        public.user_role not null default 'client',
  created_at  timestamptz not null default now()
);

create table if not exists public.service_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  sort_order  integer not null default 0
);

-- price_pence 0 means "price not published" (the site shows "Book for pricing");
-- such services must not be opened for online booking until a price is set.
-- prescription_only / min_age exist for the injectables decision and are unused
-- while Zeekarh is skincare-only: prescription_only hides the price and routes
-- to a consultation; min_age 18 is a hard 18+.
create table if not exists public.services (
  id                  uuid primary key default gen_random_uuid(),
  category_id         uuid references public.service_categories (id) on delete set null,
  slug                text not null unique,
  name                text not null,
  description         text,
  image_url           text,
  price_pence         integer not null check (price_pence >= 0),
  -- 0 = use the deposit rule in business_settings; otherwise a flat override.
  deposit_pence       integer not null default 0 check (deposit_pence >= 0),
  duration_minutes    integer not null check (duration_minutes > 0),
  buffer_before_min   integer not null default 0 check (buffer_before_min between 0 and 60),
  buffer_after_min    integer not null default 0 check (buffer_after_min between 0 and 60),
  prescription_only   boolean not null default false,
  min_age             integer not null default 0 check (min_age in (0, 18)),
  is_active           boolean not null default true,
  sort_order          integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Find-or-create by phone: phone is the identity key for guest bookings.
-- `notes` is for preferences ("prefers evening appointments"). It must not hold
-- treatment or health information until the Art. 9 consent flow exists (Phase 4).
create table if not exists public.clients (
  id                    uuid primary key default gen_random_uuid(),
  auth_user_id          uuid unique references public.profiles (id) on delete set null,
  full_name             text not null,
  phone                 text not null unique,
  email                 text,
  date_of_birth         date,
  marketing_opt_in      boolean not null default false,
  marketing_opt_in_at   timestamptz,
  notes                 text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz
);

-- All times are timestamptz; the local calendar date is derived in Europe/London
-- (business_settings.timezone). The owner sets opening hours per weekday.
create table if not exists public.availability_rules (
  id            uuid primary key default gen_random_uuid(),
  day_of_week   integer not null unique check (day_of_week between 0 and 6),  -- 0 = Sunday … 6 = Saturday
  open_time     time not null,
  close_time    time not null,
  is_active     boolean not null default true,
  check (close_time > open_time)
);

-- Holidays, illness, lunch breaks. NULL start/end = whole day. repeat_weekly
-- makes the row recur on block_date's weekday (e.g. every Wednesday off).
create table if not exists public.blocked_slots (
  id              uuid primary key default gen_random_uuid(),
  block_date      date not null,
  start_time      time,
  end_time        time,
  repeat_weekly   boolean not null default false,
  reason          text,
  check ((start_time is null) = (end_time is null)),
  check (end_time is null or end_time > start_time)
);

create table if not exists public.bookings (
  id                    uuid primary key default gen_random_uuid(),
  reference             text not null unique,                   -- shown to the client, e.g. ZK-7F3K2A
  client_id             uuid not null references public.clients (id),
  service_id            uuid not null references public.services (id),
  scheduled_at          timestamptz not null,
  duration_minutes      integer not null check (duration_minutes > 0),
  buffer_before_min     integer not null default 0 check (buffer_before_min between 0 and 60),
  buffer_after_min      integer not null default 0 check (buffer_after_min between 0 and 60),
  -- Snapshots of the service at booking time: the room is held for this range.
  occupied_from         timestamptz generated always as
                          (public.plus_minutes(scheduled_at, -buffer_before_min)) stored,
  occupied_until        timestamptz generated always as
                          (public.plus_minutes(scheduled_at, duration_minutes + buffer_after_min)) stored,
  status                public.booking_status not null default 'pending_payment',
  payment_status        public.booking_payment_status not null default 'unpaid',
  total_pence           integer not null check (total_pence >= 0),
  deposit_pence         integer not null default 0 check (deposit_pence between 0 and total_pence),
  amount_paid_pence     integer not null default 0,
  balance_pence         integer generated always as (total_pence - amount_paid_pence) stored,
  channel               text not null default 'online' check (channel in ('online', 'admin', 'walk_in')),
  client_notes          text,
  admin_notes           text,
  cancelled_at          timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz
);

-- Snapshot of the service name/price/duration so later catalogue edits do not
-- rewrite history (the reference keeps the same shape).
create table if not exists public.booking_items (
  id                uuid primary key default gen_random_uuid(),
  booking_id        uuid not null references public.bookings (id) on delete cascade,
  service_id        uuid not null references public.services (id),
  name              text not null,
  price_pence       integer not null check (price_pence >= 0),
  duration_minutes  integer not null check (duration_minutes > 0),
  sort_order        integer not null default 0
);

-- Pre-treatment intake / consent per booking. `answers` can contain health
-- information (special-category data): admin-only, 8-year retention setting.
create table if not exists public.consent_forms (
  id              uuid primary key default gen_random_uuid(),
  token           text not null unique,                           -- sent in the confirmation email
  booking_id      uuid unique references public.bookings (id) on delete cascade,
  client_id       uuid references public.clients (id) on delete set null,
  answers         jsonb not null default '{}'::jsonb,
  consent_version text,                                          -- version of the consent text signed
  signature       text,
  signed_name     text,
  signed_at       timestamptz,
  created_at      timestamptz not null default now()
);

create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  description      text,
  category_slug    text,
  image_url        text,
  images           jsonb not null default '[]'::jsonb,          -- ordered list of image URLs
  price_pence      integer not null check (price_pence >= 0),
  stock            integer not null default 0 check (stock >= 0),
  is_active        boolean not null default true,
  show_in_shop     boolean not null default true,
  seo_title        text,
  seo_description  text,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.product_variants (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  group_label   text,                                           -- e.g. "Size"
  label         text not null,                                  -- e.g. "30 ml"
  price_pence   integer check (price_pence is null or price_pence >= 0),  -- NULL = use the product price
  stock         integer not null default 0 check (stock >= 0),
  image_url     text,
  is_active     boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.orders (
  id                  uuid primary key default gen_random_uuid(),
  reference           text not null unique,
  client_id           uuid references public.clients (id) on delete set null,
  customer_name       text not null,
  customer_email      text not null,
  customer_phone      text,
  fulfillment         text not null default 'collection' check (fulfillment in ('collection', 'delivery')),
  delivery_address    jsonb,                                    -- {line1, line2, city, postcode}
  delivery_fee_pence  integer not null default 0 check (delivery_fee_pence >= 0),
  subtotal_pence      integer not null check (subtotal_pence >= 0),
  total_pence         integer not null check (total_pence >= 0),
  status              text not null default 'pending_payment'
                        check (status in ('pending_payment', 'paid', 'dispatched', 'completed', 'cancelled')),
  customer_note       text,
  admin_note          text,
  dispatched_at       timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (fulfillment <> 'delivery' or delivery_address is not null)
);

create table if not exists public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  product_id        uuid references public.products (id) on delete set null,
  variant_id        uuid references public.product_variants (id) on delete set null,
  name              text not null,
  unit_price_pence  integer not null check (unit_price_pence >= 0),
  qty               integer not null check (qty > 0),
  line_total_pence  integer not null check (line_total_pence >= 0)
);

-- One row per money movement, for bookings (booking_id) and shop orders
-- (order_id). provider_ref is the Stripe Checkout Session / PaymentIntent id and
-- the webhook's dedupe key. Refunds are separate rows with status 'refunded';
-- sync_booking_payment_status() nets them against the booking.
-- A Stripe row only counts towards the booking once webhook_verified is true.
create table if not exists public.payments (
  id                uuid primary key default gen_random_uuid(),
  booking_id        uuid references public.bookings (id) on delete set null,
  order_id          uuid references public.orders (id) on delete set null,
  client_id         uuid references public.clients (id) on delete set null,
  provider          text not null default 'stripe' check (provider in ('stripe', 'manual')),
  provider_ref      text not null unique,
  amount_pence      integer not null check (amount_pence > 0),
  currency          char(3) not null default 'GBP',
  status            public.payment_status not null default 'pending',
  webhook_verified  boolean not null default false,
  raw_response      jsonb,
  paid_at           timestamptz,
  created_at        timestamptz not null default now()
);

-- Owner-editable key/value store. The public may read only whitelisted keys.
create table if not exists public.business_settings (
  key    text primary key,
  value  jsonb not null
);

create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  phone       text,
  message     text not null,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Append-only. Written by audit_row(); the owner can read but never change it.
create table if not exists public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor       uuid references public.profiles (id) on delete set null,  -- NULL = server/webhook
  actor_role  text,
  table_name  text not null,
  row_id      text,
  action      text not null,
  changes     jsonb,
  created_at  timestamptz not null default now()
);

-- ─── Indexes ────────────────────────────────────────────────────────────────

create index if not exists bookings_scheduled_at_idx      on public.bookings (scheduled_at);
create index if not exists bookings_client_id_idx         on public.bookings (client_id);
create index if not exists payments_booking_id_idx        on public.payments (booking_id);
create index if not exists payments_order_id_idx          on public.payments (order_id);
create index if not exists order_items_order_id_idx       on public.order_items (order_id);
create index if not exists product_variants_product_id_idx on public.product_variants (product_id);
create index if not exists blocked_slots_date_idx         on public.blocked_slots (block_date);
create index if not exists consent_forms_client_id_idx    on public.consent_forms (client_id);
create index if not exists audit_log_created_at_idx       on public.audit_log (created_at);

-- ─── Double-booking guard ───────────────────────────────────────────────────
-- The database itself refuses two live bookings that occupy the same minutes,
-- including buffers. A 'pending_payment' booking holds its slot while the client
-- is paying; the app must cancel stale pending bookings after
-- business_settings.pending_payment_ttl_minutes.

do $$ begin
  alter table public.bookings
    add constraint bookings_no_overlap
    exclude using gist (tstzrange(occupied_from, occupied_until) with &&)
    where (deleted_at is null
           and status in ('pending_payment', 'confirmed', 'in_progress'));
exception when duplicate_object or duplicate_table then null; end $$;

-- Also refuse a booking that lands on a blocked slot (holiday, break, day off).
create or replace function public.assert_not_blocked()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  tz          text;
  local_date  date;
  dow         int;
  occ_from    timestamptz;
  occ_until   timestamptz;
  blk         record;
  blk_start   timestamptz;
  blk_end     timestamptz;
begin
  if new.deleted_at is not null or new.status in ('cancelled', 'no_show') then
    return new;
  end if;

  -- Generated columns are only computed after BEFORE triggers run, so the
  -- occupied range is derived here from the row's own values.
  occ_from  := public.plus_minutes(new.scheduled_at, -new.buffer_before_min);
  occ_until := public.plus_minutes(new.scheduled_at, new.duration_minutes + new.buffer_after_min);

  select value #>> '{}' into tz from public.business_settings where key = 'timezone';
  tz := coalesce(tz, 'Europe/London');

  -- Local calendar date of the appointment. (A buffer that crosses midnight is
  -- still compared as a full timestamptz range below; only the day-matching
  -- of the block uses this date.)
  local_date := (new.scheduled_at at time zone tz)::date;
  dow := extract(dow from local_date)::int;   -- 0 = Sunday … 6 = Saturday

  for blk in
    select b.* from public.blocked_slots b
    where (b.repeat_weekly and extract(dow from b.block_date)::int = dow)
       or (not b.repeat_weekly and b.block_date = local_date)
  loop
    if blk.start_time is null then
      blk_start := local_date::timestamp at time zone tz;
      blk_end   := (local_date + 1)::timestamp at time zone tz;
    else
      blk_start := (local_date::timestamp + blk.start_time) at time zone tz;
      blk_end   := (local_date::timestamp + blk.end_time)   at time zone tz;
    end if;

    if occ_from < blk_end and occ_until > blk_start then
      raise exception using
        errcode = 'SB001',
        message = 'slot_blocked',
        detail  = format('Overlaps a blocked slot (%s on %s)',
                         coalesce(blk.reason, 'blocked'),
                         to_char(local_date, 'DD Mon YYYY'));
    end if;
  end loop;

  return new;
end $$;

drop trigger if exists bookings_block_guard on public.bookings;
create trigger bookings_block_guard
  before insert or update of scheduled_at, duration_minutes, buffer_before_min,
                   buffer_after_min, status, deleted_at
  on public.bookings
  for each row execute function public.assert_not_blocked();

-- ─── Payment sync ───────────────────────────────────────────────────────────
-- Recomputes the booking's paid amount and payment status whenever one of its
-- payments changes. Only verified money counts: a Stripe row must have
-- webhook_verified = true (set by the signed webhook handler), and a 'manual'
-- row is one the owner entered. Moving the booking to 'confirmed' is still the
-- webhook handler's job — never trust the client.

create or replace function public.sync_booking_payment_status()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  target_booking  uuid;
  gross_pence     int;
  net_pence       int;
  booking_total   int;
begin
  target_booking := case tg_op when 'DELETE' then old.booking_id else new.booking_id end;
  if target_booking is null then
    return coalesce(new, old);   -- shop order or desk sale: nothing to sync here
  end if;

  select
    coalesce(sum(amount_pence) filter (where status = 'success' and counts), 0),
    coalesce(sum(amount_pence) filter (where status = 'success' and counts), 0)
      - coalesce(sum(amount_pence) filter (where status = 'refunded' and counts), 0)
  into gross_pence, net_pence
  from public.payments
  cross join lateral (
    select (webhook_verified or provider = 'manual') as counts
  ) c
  where booking_id = target_booking;

  select total_pence into booking_total from public.bookings where id = target_booking;

  update public.bookings set
    amount_paid_pence = greatest(net_pence, 0),
    payment_status = (case
      when gross_pence = 0 then 'unpaid'
      when net_pence <= 0 then 'refunded'
      when net_pence >= booking_total then 'paid_in_full'
      else 'deposit_paid'
    end)::public.booking_payment_status
  where id = target_booking;

  return coalesce(new, old);
end $$;

drop trigger if exists payments_sync_booking on public.payments;
create trigger payments_sync_booking
  after insert or delete or update of status, amount_pence, webhook_verified, provider
  on public.payments
  for each row execute function public.sync_booking_payment_status();

-- ─── Audit ──────────────────────────────────────────────────────────────────

create or replace function public.audit_row()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.audit_log (actor, actor_role, table_name, row_id, action, changes)
  values (
    auth.uid(),
    coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'console'),
    tg_table_name,
    (case tg_op when 'DELETE' then old.id else new.id end)::text,
    lower(tg_op),
    case tg_op when 'DELETE' then to_jsonb(old) else to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

drop trigger if exists bookings_audit on public.bookings;
create trigger bookings_audit after insert or update or delete on public.bookings
  for each row execute function public.audit_row();

drop trigger if exists payments_audit on public.payments;
create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function public.audit_row();

drop trigger if exists orders_audit on public.orders;
create trigger orders_audit after insert or update or delete on public.orders
  for each row execute function public.audit_row();

-- ─── updated_at ─────────────────────────────────────────────────────────────

drop trigger if exists services_touch_updated_at on public.services;
create trigger services_touch_updated_at before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists clients_touch_updated_at on public.clients;
create trigger clients_touch_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

drop trigger if exists bookings_touch_updated_at on public.bookings;
create trigger bookings_touch_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists product_variants_touch_updated_at on public.product_variants;
create trigger product_variants_touch_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

drop trigger if exists orders_touch_updated_at on public.orders;
create trigger orders_touch_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- ─── Auth ───────────────────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Row-level security ─────────────────────────────────────────────────────

-- True only for the signed-in owner. SECURITY DEFINER so the policy check does
-- not recurse into the profiles policies it is used in. (Defined here, after
-- the tables: a SQL function body is validated when it is created.)
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles            enable row level security;
alter table public.service_categories  enable row level security;
alter table public.services            enable row level security;
alter table public.clients             enable row level security;
alter table public.availability_rules  enable row level security;
alter table public.blocked_slots       enable row level security;
alter table public.bookings            enable row level security;
alter table public.booking_items       enable row level security;
alter table public.consent_forms       enable row level security;
alter table public.products            enable row level security;
alter table public.product_variants    enable row level security;
alter table public.orders              enable row level security;
alter table public.order_items         enable row level security;
alter table public.payments            enable row level security;
alter table public.business_settings   enable row level security;
alter table public.contact_messages    enable row level security;
alter table public.audit_log           enable row level security;

-- force_row_level_security is not needed: the tables are owned by postgres and
-- the app never connects as postgres.

-- Postgres-level GRANT privileges (RLS sits on top of them). Broad grants are
-- safe because every table above has RLS enabled — a role may attempt, the
-- policies decide. If these are missing, the API rejects requests with
-- "permission denied" (42501) before RLS is ever consulted. Kept in sync with
-- 0003_grants.sql, which fixes projects where the automatic defaults are absent.
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select on tables to anon, authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

-- Public catalogues: anyone may read what is live; the owner may do anything.
drop policy if exists service_categories_public_read on public.service_categories;
create policy service_categories_public_read on public.service_categories
  for select using (true);

drop policy if exists service_categories_admin_all on public.service_categories;
create policy service_categories_admin_all on public.service_categories
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services
  for select using (is_active);

drop policy if exists services_admin_all on public.services;
create policy services_admin_all on public.services
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products
  for select using (is_active and show_in_shop);

drop policy if exists products_admin_all on public.products;
create policy products_admin_all on public.products
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists product_variants_public_read on public.product_variants;
create policy product_variants_public_read on public.product_variants
  for select using (exists (
    select 1 from public.products p
    where p.id = product_variants.product_id and p.is_active and p.show_in_shop
  ));

drop policy if exists product_variants_admin_all on public.product_variants;
create policy product_variants_admin_all on public.product_variants
  using (public.is_admin()) with check (public.is_admin());

-- Settings: the public reads only the keys the booking UI needs.
drop policy if exists settings_public_read on public.business_settings;
create policy settings_public_read on public.business_settings
  for select using (key in (
    'business_name', 'address', 'phone', 'whatsapp', 'instagram_url', 'hours',
    'timezone', 'currency', 'deposit_mode', 'deposit_percent', 'deposit_flat_pence',
    'cancellation_cutoff_hours', 'min_lead_hours'
  ));

drop policy if exists settings_admin_all on public.business_settings;
create policy settings_admin_all on public.business_settings
  using (public.is_admin()) with check (public.is_admin());

-- Profiles: a user sees and edits their own row but can never change their own
-- role; the owner can do anything.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and role = 'client');

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  using (public.is_admin()) with check (public.is_admin());

-- Owner-only tables: no policy for anyone else, so the anon and authenticated
-- roles are denied. Writes from the booking wizard and the Stripe webhook come
-- in with the service-role key, which bypasses RLS.
drop policy if exists availability_rules_admin_all on public.availability_rules;
create policy availability_rules_admin_all on public.availability_rules
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists blocked_slots_admin_all on public.blocked_slots;
create policy blocked_slots_admin_all on public.blocked_slots
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists clients_admin_all on public.clients;
create policy clients_admin_all on public.clients
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists bookings_admin_all on public.bookings;
create policy bookings_admin_all on public.bookings
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists booking_items_admin_all on public.booking_items;
create policy booking_items_admin_all on public.booking_items
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists consent_forms_admin_all on public.consent_forms;
create policy consent_forms_admin_all on public.consent_forms
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists orders_admin_all on public.orders;
create policy orders_admin_all on public.orders
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists order_items_admin_all on public.order_items;
create policy order_items_admin_all on public.order_items
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists payments_admin_all on public.payments;
create policy payments_admin_all on public.payments
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists contact_messages_admin_all on public.contact_messages;
create policy contact_messages_admin_all on public.contact_messages
  using (public.is_admin()) with check (public.is_admin());

-- Append-only even for the owner: read, never write.
drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log
  for select using (public.is_admin());
