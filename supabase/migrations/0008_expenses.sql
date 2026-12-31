-- =============================================================================
-- Zeekarh Cosmetics — expenses (owner back office)
-- Run after 0001–0007, in numeric order. Safe to re-run.
--
-- Owner-only financial data: RLS allows access ONLY to the admin role —
-- clients and anonymous visitors get nothing (not even read).
-- =============================================================================

create table if not exists public.expenses (
  id          uuid primary key default gen_random_uuid(),
  spent_on    date not null default current_date,
  category    text not null default 'other' check (
                category in ('rent', 'stock', 'marketing', 'utilities', 'insurance', 'equipment', 'other')),
  description text,
  amount_pence integer not null check (amount_pence > 0),
  receipt_url text,
  created_at  timestamptz not null default now()
);

alter table public.expenses enable row level security;

drop policy if exists expenses_admin on public.expenses;
create policy expenses_admin on public.expenses
  using (public.is_admin()) with check (public.is_admin());

-- No anon/authenticated grants at all: this table is invisible to everyone
-- except the owner (RLS admin policy) and the server role.
grant select, insert, update, delete on public.expenses to authenticated;
