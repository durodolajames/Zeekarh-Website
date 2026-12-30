-- =============================================================================
-- Zeekarh Cosmetics — client identity integrity
-- Run after 0001–0004, in numeric order. Safe to re-run.
--
-- One person, one clean record (UK GDPR accuracy principle, Art. 5(1)(d)):
--   • phone is the guest recognition key and is normalized to E.164 by a
--     BEFORE trigger, so every write path (API, admin tools, imports) gets
--     the same guarantee — "07700 900000", "+44 7700 900000" and
--     "+447700900000" are one client, not three;
--   • an E.164 CHECK rejects anything that cannot be a real number;
--   • email is stored lowercased/trimmed (a contact detail and merge hint,
--     deliberately NOT a uniqueness key — shared family emails are common);
--   • the client's true identity remains the row UUID; phone never appears
--     in bookings, payments or consent records.
-- =============================================================================

-- Pure text-in/text-out normalizer, reusable anywhere (SQL function so the
-- trigger and future tools share one definition).
create or replace function public.normalize_phone(raw text)
returns text
language sql immutable
as $$
  select case
    when d is null or d = '' then null
    when left(d, 1) = '+' then d
    when left(d, 1) = '0' then '+44' || right(d, length(d) - 1)
    else '+' || d
  end
  from (select regexp_replace(raw, '[^0-9+]', '', 'g') as d) s;
$$;

create or replace function public.normalize_client_contact()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.phone := public.normalize_phone(new.phone);
  new.email := btrim(lower(coalesce(new.email, '')));
  if new.email = '' then
    new.email := null;
  end if;
  return new;
end;
$$;

drop trigger if exists clients_normalize_contact on public.clients;
create trigger clients_normalize_contact
  before insert or update on public.clients
  for each row execute function public.normalize_client_contact();

-- E.164: '+' then 8–14 digits, first digit 1–9. Runs after the trigger.
alter table public.clients
  drop constraint if exists clients_phone_e164;
alter table public.clients
  add constraint clients_phone_e164 check (phone ~ '^\+[1-9]\d{7,14}$');
