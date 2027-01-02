-- =============================================================================
-- Zeekarh Cosmetics — appointment reminders + expense receipts
-- Run after 0001–0009, in numeric order. Safe to re-run.
--
-- reminder_sent_at: guards the 24-hour appointment reminder so it fires once
--   per booking (sent by the daily cron, /api/cron/appointments).
-- receipts bucket: PRIVATE storage for expense receipts. The owner's admin
--   session uploads files; reads happen via short-lived signed URLs generated
--   server-side, so no browser read policy is needed.
-- =============================================================================

alter table public.bookings
  add column if not exists reminder_sent_at timestamptz;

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
