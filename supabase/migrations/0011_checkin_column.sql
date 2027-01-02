-- =============================================================================
-- Zeekarh Cosmetics — post-treatment check-in column
-- Run after 0001–0010, in numeric order. Safe to re-run.
--
-- checkin_sent_at: guards the once-only 14-day post-treatment check-in +
-- review-request email (sent by the daily cron, /api/cron/appointments).
-- =============================================================================

alter table public.bookings
  add column if not exists checkin_sent_at timestamptz;
