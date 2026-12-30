-- =============================================================================
-- Zeekarh Cosmetics — availability engine (Phase 2: booking)
-- Run after 0001–0003, in numeric order. Safe to re-run.
--
-- available_slots(service_slug, from_date, days) computes the bookable start
-- times per day:
--   opening hours (availability_rules) minus blocked slots minus live bookings
--   (confirmed/in_progress, or unpaid holds younger than the pending-payment
--   TTL), snapped to a 15-minute grid, with the service's buffers kept clear,
--   inside the business timezone, no sooner than min_lead_hours from now.
--
-- SECURITY DEFINER on purpose: the public booking page asks for slots without
-- being signed in, and the function must see every booking to give honest
-- availability — it exposes only slot times, never booking data.
-- =============================================================================

-- Timestamped acceptance of the booking policies (cancellation window,
-- express waiver for specific-date bookings). See the wizard's checkbox.
alter table public.bookings
  add column if not exists policies_agreed_at timestamptz;

-- Replacing the function with a new signature leaves the old overload behind;
-- drop it first so calls resolve unambiguously.
drop function if exists public.available_slots(text, date, integer);

create or replace function public.available_slots(
  p_service_slug text,
  p_from date,
  p_days integer default 14,
  -- Reschedule support: ignore one booking's own hold so moving within the
  -- same evening doesn't collide with itself.
  p_exclude_booking_id uuid default null
)
returns table (booking_day date, slots timestamptz[])
language plpgsql stable
security definer
set search_path = public
as $$
declare
  v_tz             text;
  v_lead_h         int;
  v_ttl_min        int;
  v_svc            public.services%rowtype;
  v_rule           public.availability_rules%rowtype;
  v_i              int;
  v_dow            int;
  v_open_local     timestamp;
  v_close_local    timestamp;
  v_cand_local     timestamp;
  v_cand           timestamptz;
  v_occ_start      timestamptz;
  v_occ_end        timestamptz;
  v_min_start_local timestamp;
  v_ok             boolean;
  v_busy           int;
  v_blk            record;
  v_blk_start      timestamptz;
  v_blk_end        timestamptz;
begin
  select value #>> '{}' into v_tz      from public.business_settings where key = 'timezone';
  select (value #>> '{}')::int into v_lead_h  from public.business_settings where key = 'min_lead_hours';
  select (value #>> '{}')::int into v_ttl_min from public.business_settings where key = 'pending_payment_ttl_minutes';
  v_tz      := coalesce(v_tz, 'Europe/London');
  v_lead_h  := coalesce(v_lead_h, 24);
  v_ttl_min := coalesce(v_ttl_min, 30);

  -- Unpriced or inactive services are not bookable online.
  select * into v_svc
  from public.services
  where slug = p_service_slug and is_active and price_pence > 0;
  if not found then
    return;
  end if;

  v_min_start_local := timezone(v_tz, now())::timestamp + make_interval(hours => v_lead_h);

  for v_i in 0 .. coalesce(p_days, 14) - 1 loop
    booking_day := p_from + v_i;
    slots := '{}'::timestamptz[];
    v_dow := extract(dow from booking_day)::int;

    select * into v_rule
    from public.availability_rules
    where day_of_week = v_dow and is_active;

    if found then
      v_open_local  := booking_day::timestamp + v_rule.open_time;
      v_close_local := booking_day::timestamp + v_rule.close_time;
      v_cand_local  := v_open_local + make_interval(mins => v_svc.buffer_before_min);

      -- Step the wall clock in 15-minute increments (DST-safe: the window is
      -- converted per candidate, never crossed with absolute arithmetic).
      while v_cand_local + make_interval(mins => v_svc.duration_minutes + v_svc.buffer_after_min)
            <= v_close_local
      loop
        v_ok   := v_cand_local >= v_min_start_local;
        v_cand := (v_cand_local at time zone v_tz);

        if v_ok then
          v_occ_start := (v_cand_local - make_interval(mins => v_svc.buffer_before_min)) at time zone v_tz;
          v_occ_end   := (v_cand_local + make_interval(mins => v_svc.duration_minutes + v_svc.buffer_after_min)) at time zone v_tz;
        end if;

        -- Blocked slots: whole-day, part-day, and weekly repeats.
        if v_ok then
          for v_blk in
            select * from public.blocked_slots b
            where (b.repeat_weekly and extract(dow from b.block_date)::int = v_dow)
               or (not b.repeat_weekly and b.block_date = booking_day)
          loop
            if v_blk.start_time is null then
              v_blk_start := booking_day::timestamp at time zone v_tz;
              v_blk_end   := (booking_day + 1)::timestamp at time zone v_tz;
            else
              v_blk_start := (booking_day::timestamp + v_blk.start_time) at time zone v_tz;
              v_blk_end   := (booking_day::timestamp + v_blk.end_time) at time zone v_tz;
            end if;
            if v_occ_start < v_blk_end and v_occ_end > v_blk_start then
              v_ok := false;
              exit;
            end if;
          end loop;
        end if;

        -- Live bookings: confirmed/in_progress always block; unpaid holds block
        -- only while fresh (older ones are released to the next booker).
        if v_ok then
          select count(*) into v_busy
          from public.bookings b
          where b.deleted_at is null
            and (p_exclude_booking_id is null or b.id <> p_exclude_booking_id)
            and (
              b.status in ('confirmed', 'in_progress')
              or (b.status = 'pending_payment' and b.created_at > now() - make_interval(mins => v_ttl_min))
            )
            and b.occupied_from < v_occ_end
            and b.occupied_until > v_occ_start;
          if v_busy > 0 then
            v_ok := false;
          end if;
        end if;

        if v_ok then
          slots := array_append(slots, v_cand);
        end if;

        v_cand_local := v_cand_local + interval '15 minutes';
      end loop;
    end if;

    return next;
  end loop;
end;
$$;

-- The function is SECURITY DEFINER; keep EXECUTE explicit rather than relying
-- on the Postgres default grant to PUBLIC.
revoke execute on function public.available_slots(text, date, integer, uuid) from public;
grant execute on function public.available_slots(text, date, integer, uuid)
  to anon, authenticated, service_role;
