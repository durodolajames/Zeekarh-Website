// Runs supabase/migrations/0001–0004 in real PostgreSQL (PGlite) and exercises
// the availability engine end to end: opening hours, blocked slots, buffers,
// unpaid-hold TTLs and the minimum-lead rule.  npm run test:db
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (name) => readFileSync(join(root, "supabase", "migrations", name), "utf8");

const db = new PGlite();
let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  -- ${detail}` : ""}`);
};
const eq = (name, actual, expected) =>
  check(name, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)}`);

// ── Supabase stubs (auth schema + the API roles the grants mention) ──────────
await db.exec("create schema if not exists auth");
await db.exec(`create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb
)`);
await db.exec(`create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('zk.uid', true), '')::uuid
$$`);
await db.exec("create role anon nologin");
await db.exec("create role authenticated nologin");
await db.exec("create role service_role nologin");
await db.exec("create schema if not exists storage");
await db.exec("create table storage.buckets (id text primary key, name text, public boolean default false)");
await db.exec("create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text)");

for (const file of ["0001_schema.sql", "0002_seed.sql", "0003_grants.sql", "0004_availability.sql", "0005_clients_integrity.sql", "0006_merge_clients.sql", "0007_testimonials_admin_grants.sql", "0008_expenses.sql", "0009_content.sql", "0010_reminders_receipts.sql", "0011_checkin_column.sql"]) {
  await db.exec(read(file));
}
check("all eleven migration files run", true);

const q = (text, params = []) => db.query(text, params);
const scalar = async (text, params = []) => Object.values((await q(text, params)).rows[0])[0];
const toMs = (v) => (v instanceof Date ? v.getTime() : new Date(v).getTime());
// PGlite gives `date` columns back as local-midnight Dates; normalise to YYYY-MM-DD.
const dayKey = (v) =>
  typeof v === "string"
    ? v.slice(0, 10)
    : new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(v);

// Slot helpers -------------------------------------------------------------
const slotsFor = async (slug, from, days = 1, exclude = null) => {
  const r = await q("select * from available_slots($1, $2, $3, $4)", [slug, from, days, exclude]);
  return r.rows;
};
const london = async (dateStr, timeStr) =>
  toMs((await q("select ($1::timestamp + $2::time) at time zone 'Europe/London' as t", [dateStr, timeStr])).rows[0].t);
const timesOf = (row) => (row.slots ?? []).map(toMs);

// A Monday at least a week out, so the tests never touch today's lead-time rule.
const monday = await scalar(`
  select to_char(current_date + ((8 - extract(dow from current_date))::int % 7), 'YYYY-MM-DD')
`);

// Deterministic lead time for the core tests; restored at the end.
await q("update business_settings set value = '0'::jsonb where key = 'min_lead_hours'");

// ── Shape ────────────────────────────────────────────────────────────────────
const allDays = await slotsFor("deep-cleanse-sculpt-facial", monday, 14);
eq("returns 14 day rows", allDays.length, 14);
eq("unknown service returns no rows", (await slotsFor("not-a-service", monday, 3)).length, 0);

// ── Opening hours: Mon–Fri 18:00–19:30, 45-min treatment → 4 starts ─────────
const mondayRow = allDays.find((r) => dayKey(r.booking_day) === monday);
eq(
  "Monday 45-min slots are 18:00/18:15/18:30/18:45 London",
  timesOf(mondayRow),
  await Promise.all(["18:00", "18:15", "18:30", "18:45"].map((t) => london(monday, t)))
);
const sunday = await scalar(`select to_char($1::date - 1, 'YYYY-MM-DD')`, [monday]);
check(
  "Sunday 13:00–18:00 window gives 18 starts",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", sunday))[0]).length === 18
);

// ── Existing booking removes overlapping candidates ──────────────────────────
const svcId = await scalar("select id from services where slug = 'deep-cleanse-sculpt-facial'");
const clientId = await scalar("insert into clients (full_name, phone) values ('Test A', '+447700900010') returning id");
const firstSlot = timesOf(mondayRow)[0];
await q(
  `insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, total_pence, deposit_pence, status)
   values ('ZK-T1', $1, $2, $3, 45, 7000, 3500, 'confirmed')`,
  [clientId, svcId, new Date(firstSlot).toISOString()]
);
eq(
  "booking at 18:00 leaves only 18:45",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday))[0]),
  [await london(monday, "18:45")]
);
const ownId = await scalar("select id from bookings where reference = 'ZK-T1'");
eq(
  "excluding its own hold lets a booking see the full evening (reschedule)",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday, 1, ownId))[0]).length,
  4
);

// ── Blocked slot empties the day ─────────────────────────────────────────────
await q("insert into blocked_slots (block_date, start_time, end_time, reason) values ($1, '18:30', '19:00', 'test')", [monday]);
eq("blocked 18:30–19:00 empties the day", timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday))[0]), []);

// ── Cancelling frees the slot again ──────────────────────────────────────────
await q("delete from blocked_slots where reason = 'test'");
await q("update bookings set status = 'cancelled' where reference = 'ZK-T1'");
eq(
  "cancel + unblock restores 4 slots",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday))[0]).length,
  4
);

// ── Unpaid holds block while fresh, stop blocking once stale ─────────────────
await q(
  `insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, total_pence, deposit_pence, status)
   values ('ZK-T2', $1, $2, $3, 45, 7000, 3500, 'pending_payment')`,
  [clientId, svcId, new Date(firstSlot).toISOString()]
);
eq(
  "fresh unpaid hold at 18:00 leaves only 18:45",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday))[0]),
  [await london(monday, "18:45")]
);
await q("update bookings set created_at = now() - interval '31 minutes' where reference = 'ZK-T2'");
eq(
  "stale unpaid hold (past 30-min TTL) releases the diary",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday))[0]).length,
  4
);
await q("delete from bookings where reference = 'ZK-T2'");

// ── Buffers push neighbours out ──────────────────────────────────────────────
await q(
  `insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, buffer_after_min, total_pence, deposit_pence, status)
   values ('ZK-T3', $1, $2, $3, 45, 15, 7000, 3500, 'confirmed')`,
  [clientId, svcId, new Date(firstSlot).toISOString()]
);
eq(
  "15-min buffer after an 18:00 booking empties the rest of the evening",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", monday))[0]),
  []
);
await q("delete from bookings where reference = 'ZK-T3'");

// ── Weekly repeats ───────────────────────────────────────────────────────────
await q("insert into blocked_slots (block_date, repeat_weekly, reason) values ($1, true, 'monday off')", [monday]);
const nextNextMonday = await scalar("select to_char($1::date + 7, 'YYYY-MM-DD')", [monday]);
eq(
  "weekly Monday block clears the following Monday too",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", nextNextMonday))[0]),
  []
);
await q("delete from blocked_slots where reason = 'monday off'");
eq(
  "removing the weekly block restores it",
  timesOf((await slotsFor("deep-cleanse-sculpt-facial", nextNextMonday))[0]).length,
  4
);

// ── Minimum lead time (real setting: 24h) ────────────────────────────────────
await q("update business_settings set value = '24'::jsonb where key = 'min_lead_hours'");
const today = await scalar("select to_char(current_date, 'YYYY-MM-DD')");
const leadWindow = await slotsFor("deep-cleanse-sculpt-facial", today, 14);
eq("with 24h lead, today is fully closed", timesOf(leadWindow[0]), []);
check(
  "the rest of the fortnight still shows slots",
  leadWindow.slice(1).some((r) => timesOf(r).length > 0)
);

// ── policies_agreed_at column exists ────────────────────────────────────────
eq(
  "bookings.policies_agreed_at exists",
  await scalar(
    "select count(*) from information_schema.columns where table_name = 'bookings' and column_name = 'policies_agreed_at'"
  ),
  1
);

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
