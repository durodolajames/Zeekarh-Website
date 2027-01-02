-- =============================================================================
-- Zeekarh Cosmetics — reminders, hold expiry + expense receipts
-- Run after 0001–0009, in numeric order. Safe to re-run.
--
-- reminder_sent_at: guards the 24-hour appointment reminder so it fires once
--   per booking (sent by the daily cron, /api/cron/appointments).
-- release_stale_holds trigger: the moment someone books a slot that only a
--   STALE unpaid hold (past its TTL) is occupying, that dead hold is
--   auto-cancelled first — so the new booking always succeeds and the diary
--   self-cleans even between daily cron runs.
-- receipts bucket: PRIVATE storage for expense receipts. The owner's admin
--   session uploads files; reads happen via short-lived signed URLs generated
--   server-side, so no browser read policy is needed.
-- =============================================================================

alter table public.bookings
  add column if not exists reminder_sent_at timestamptz;

-- The moment a new booking lands on a slot only a stale unpaid hold is
-- occupying, sweep that hold aside (cancelled + noted) so the insert passes
-- the exclusion constraint. Fresh holds are never touched — genuine
-- double-booking attempts are still rejected by the constraint.
create or replace function public.release_stale_holds()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ttl_min  int;
  new_from timestamptz;
  new_until timestamptz;
begin
  if new.status <> 'pending_payment' then
    return new;
  end if;

  select value #>> '{}' into ttl_min
  from public.business_settings where key = 'pending_payment_ttl_minutes';
  ttl_min := coalesce(nullif(ttl_min, 0), 30);

  new_from := new.scheduled_at - (new.buffer_before_min * interval '1 minute');
  new_until := new.scheduled_at + ((new.duration_minutes + new.buffer_after_min) * interval '1 minute');

  update public.bookings
  set status = 'cancelled',
      cancelled_at = now(),
      admin_notes = coalesce(admin_notes, '') || ' [auto-released: unpaid hold expired ' || now() || ']'
  where status = 'pending_payment'
    and created_at < now() - (ttl_min * interval '1 minute')
    and tstzrange(
          occupied_from,
          occupied_until
        ) && tstzrange(new_from, new_until);

  return new;
end;
$$;

drop trigger if exists bookings_release_stale on public.bookings;
create trigger bookings_release_stale
  before insert on public.bookings
  for each row execute function public.release_stale_holds();

insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', false)
on conflict (id) do nothing;

drop policy if exists receipts_admin_insert on storage.objects;
create policy receipts_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts');

drop policy if exists receipts_admin_update on storage.objects;
create policy receipts_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'receipts') with check (bucket_id = 'receipts');

drop policy if exists receipts_admin_delete on storage.objects;
create policy receipts_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'receipts');
