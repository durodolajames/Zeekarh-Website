-- =============================================================================
-- Zeekarh Cosmetics — client merge (owner dashboard)
-- Run after 0001–0005, in numeric order. Safe to re-run.
--
-- merge_clients(source, target) folds a duplicate client into the surviving
-- one: bookings, payments, consent forms and orders are re-pointed, missing
-- contact details are filled in from the duplicate, and the duplicate is
-- soft-deleted.
--
-- Also swaps the phone uniqueness rule for a partial index: a phone must be
-- unique among ACTIVE clients only, so a merged duplicate's number becomes
-- reusable (a client changing numbers, or re-registering after deletion).
-- =============================================================================

alter table public.clients
  drop constraint if exists clients_phone_key;
create unique index if not exists clients_phone_unique
  on public.clients (phone)
  where deleted_at is null;

create or replace function public.merge_clients(source_id uuid, target_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  surviving uuid;
begin
  -- The RPC is executable by any authenticated user; the owner check must
  -- live INSIDE the function (security definer bypasses RLS).
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Only the owner may merge clients.';
  end if;

  if source_id is null or target_id is null or source_id = target_id then
    raise exception using
      errcode = 'ZK002', message = 'invalid_merge',
      detail  = 'Pick two different clients.';
  end if;

  select id into surviving
  from public.clients
  where id = target_id and deleted_at is null;
  if surviving is null then
    raise exception using
      errcode = 'ZK002', message = 'invalid_merge',
      detail  = 'The surviving client does not exist or is already deleted.';
  end if;

  -- Fill contact gaps on the survivor from the duplicate (never overwrite).
  update public.clients t
  set
    full_name = case when t.full_name in ('', 'New User') then s.full_name else t.full_name end,
    email = coalesce(t.email, s.email),
    date_of_birth = coalesce(t.date_of_birth, s.date_of_birth),
    notes = nullif(btrim(coalesce(t.notes, '') || ' ' || coalesce(s.notes, '')), '')
  from (
    select full_name, email, date_of_birth, notes
    from public.clients where id = source_id
  ) s
  where t.id = target_id;

  -- Re-point everything, then soft-delete the duplicate. Its phone frees up
  -- thanks to the partial unique index.
  update public.bookings      set client_id = target_id where client_id = source_id;
  update public.payments      set client_id = target_id where client_id = source_id;
  update public.consent_forms set client_id = target_id where client_id = source_id;
  update public.orders        set client_id = target_id where client_id = source_id;
  update public.clients
  set deleted_at = now(), notes = coalesce(notes, '') || ' [merged duplicate ' || source_id || ']'
  where id = source_id;

  return surviving;
end;
$$;

-- Owner-only via the dashboard's authenticated session.
revoke execute on function public.merge_clients(uuid, uuid) from public, anon;
grant execute on function public.merge_clients(uuid, uuid) to authenticated;
