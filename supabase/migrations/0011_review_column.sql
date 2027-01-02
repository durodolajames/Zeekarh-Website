-- =============================================================================
-- Zeekarh Cosmetics — same-day thank-you + review-request column
-- Run after 0001–0010, in numeric order. Safe to re-run.
--
-- review_sent_at: guards the once-only "thanks for coming + review request"
-- email, sent by the daily cron for bookings marked completed in the last
-- 24 hours (/api/cron/appointments).
-- =============================================================================

alter table public.bookings
  add column if not exists review_sent_at timestamptz;
