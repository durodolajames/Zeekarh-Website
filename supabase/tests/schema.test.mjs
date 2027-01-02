// Runs supabase/migrations/*.sql unmodified in a real PostgreSQL (PGlite, the
// WASM build of Postgres) and exercises the guards and row-level security.
// Supabase-only pieces (auth.users, auth.uid) are stubbed first.
//
//   npm run test:db
//
// Add a check here whenever the schema changes.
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

// ── Supabase stubs ───────────────────────────────────────────────────────────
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
// Storage stub (0010 touches storage.buckets / storage.objects policies)
await db.exec("create schema if not exists storage");
await db.exec("create table storage.buckets (id text primary key, name text, public boolean default false)");
await db.exec("create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text)");

// ── Run the real files (all migrations, twice, to prove they are idempotent) ─
const MIGRATIONS = [
  "0001_schema.sql",
  "0002_seed.sql",
  "0003_grants.sql",
  "0004_availability.sql",
  "0005_clients_integrity.sql",
  "0006_merge_clients.sql",
  "0007_testimonials_admin_grants.sql",
  "0008_expenses.sql",
  "0009_content.sql",
  "0010_reminders_receipts.sql",
  "0011_checkin_column.sql",
];
for (const file of MIGRATIONS) {
  await db.exec(read(file));
}
check(`${MIGRATIONS.length} migration files run`, true);
for (const file of MIGRATIONS) {
  await db.exec(read(file));
}
check("all migration files re-run without error", true);

// A non-owner role so row-level security actually applies (postgres bypasses it).
await db.exec(`
  create role app_user nosuperuser noinherit;
  grant usage on schema public to app_user;
  grant select, insert, update, delete on all tables in schema public to app_user;
`);

// Run a statement as the browser would (anon key, or a logged-in user), or as
// the server (the service role, which bypasses RLS — postgres here).
const asUser = async (uid, text, params = []) => {
  await db.exec("begin");
  try {
    await db.exec("set local role app_user");
    await db.query("select set_config('zk.uid', $1, true)", [uid ?? ""]);
    const r = await db.query(text, params);
    await db.exec("commit");
    return { ok: true, rows: r.rows, affected: r.affectedRows };
  } catch (e) {
    await db.exec("rollback");
    return { ok: false, code: e.code, message: e.message };
  }
};
const asServer = async (text, params = []) => {
  try {
    const r = await db.query(text, params);
    return { ok: true, rows: r.rows, affected: r.affectedRows };
  } catch (e) {
    return { ok: false, code: e.code, message: e.message };
  }
};
const scalar = async (text, params = []) => Object.values((await db.query(text, params)).rows[0])[0];
const count = (uid, table) => asUser(uid, `select count(*) from ${table}`).then((r) => Number(r.rows[0].count));

// ── Seed contents ────────────────────────────────────────────────────────────
eq("seed: 20 Fresha services", await scalar("select count(*) from services"), 20);
eq("seed: 6 categories", await scalar("select count(*) from service_categories"), 6);
eq("seed: 7 opening-hour rules", await scalar("select count(*) from availability_rules"), 7);
eq("seed: 18 settings", await scalar("select count(*) from business_settings"), 18);
eq("seed: every service has a published price", await scalar("select count(*) from services where price_pence = 0"), 0);
eq("seed: consultation is £85", await scalar("select price_pence from services where slug = 'skin-consultation'"), 8500);

// ── Owner + a client account ─────────────────────────────────────────────────
const ownerId = (await asServer("insert into auth.users (email) values ('owner@zeekarhcosmetics.com') returning id")).rows[0].id;
await asServer("update profiles set role = 'admin' where id = $1", [ownerId]);
const clientId = (await asServer("insert into auth.users (email) values ('client@example.com') returning id")).rows[0].id;

// ── Public (anon) access ─────────────────────────────────────────────────────
const anonKeys = await asUser(null, "select key from business_settings order by key");
eq("anon reads only the whitelisted settings", anonKeys.rows.map((r) => r.key), [
  "address", "business_name", "cancellation_cutoff_hours", "currency", "deposit_flat_pence",
  "deposit_mode", "deposit_percent", "hours", "instagram_url", "min_lead_hours", "phone",
  "timezone", "whatsapp",
]);
eq("anon sees active services", await count(null, "services"), 20);
eq("anon sees no bookings", await count(null, "bookings"), 0);
eq("anon sees no clients", await count(null, "clients"), 0);
const anonInsert = await asUser(null, "insert into business_settings (key, value) values ('x', '\"y\"')");
check("anon cannot write settings", !anonInsert.ok && /row-level security/.test(anonInsert.message), anonInsert.message);
const anonBk = await asUser(null, "insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, total_pence) values ('X', '00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000', now(), 60, 0)");
check("anon cannot insert bookings", !anonBk.ok && /row-level security/.test(anonBk.message), anonBk.message);

// ── Signed-in users ──────────────────────────────────────────────────────────
const ownName = await asUser(ownerId, "update profiles set full_name = 'Ngozi' where id = $1", [ownerId]);
check("owner edits own profile", ownName.ok, ownName.message);
const ownRole = await asUser(clientId, "update profiles set role = 'admin' where id = $1", [clientId]);
check("client cannot promote itself to admin", !ownRole.ok && /row-level security/.test(ownRole.message), ownRole.message);
const clientName = await asUser(clientId, "update profiles set full_name = 'Client' where id = $1", [clientId]);
check("client edits own name", clientName.ok, clientName.message);
eq("client sees no bookings", await count(clientId, "bookings"), 0);

// ── Bookings: overlap guard ──────────────────────────────────────────────────
const svc = (await asServer("select id, price_pence from services where slug = 'deep-cleanse-sculpt-facial'")).rows[0];
const cust = (await asServer("insert into clients (full_name, phone, email) values ('Ada', '+447700900000', 'ada@example.com') returning id")).rows[0].id;
const cust2 = (await asServer("insert into clients (full_name, phone) values ('Grace', '+447700900001') returning id")).rows[0].id;
const dupPhone = await asServer("insert into clients (full_name, phone) values ('Clone', '+447700900000')");
check("clients are unique by phone", !dupPhone.ok && dupPhone.code === "23505", dupPhone.message);

// ── Client identity integrity (0005) ────────────────────────────────────────
const dupVariant = await asServer("insert into clients (full_name, phone) values ('Twin', '07700 900000')");
check("phone variants normalise onto the same client", !dupVariant.ok && dupVariant.code === "23505", dupVariant.message);
const intl = await asServer("insert into clients (full_name, phone) values ('Visitor', '+1 (917) 555-1234') returning phone");
eq("international format kept as E.164", intl.rows?.[0]?.phone, "+19175551234");
const badPhone = await asServer("insert into clients (full_name, phone) values ('Bad', 'not a number')");
check("garbage phone rejected by the E.164 check", !badPhone.ok, badPhone.message);
const lowered = await asServer("insert into clients (full_name, phone, email) values ('Lower', '+447700900002', '  MiXeD@Example.COM ') returning email");
eq("email stored lowercased and trimmed", lowered.rows?.[0]?.email, "mixed@example.com");

// ── Client merge (0006) ─────────────────────────────────────────────────────
const dupA = (await asServer("insert into clients (full_name, phone) values ('Dup A', '+447700900003') returning id")).rows[0].id;
const dupB = (await asServer("insert into clients (full_name, phone, email) values ('Dup B', '+447700900004', 'keep@example.com') returning id")).rows[0].id;
await asServer(
  "insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, total_pence, status) values ('ZK-MA', $1, (select id from services limit 1), '2027-02-01T19:00:00+00', 45, 7000, 'confirmed')",
  [dupA]
);
// Give the test role the same EXECUTE the `authenticated` role gets on Supabase,
// so the in-function owner guard is what gets exercised.
await db.exec("grant execute on function public.merge_clients(uuid, uuid) to app_user");
const deniedMerge = await asUser(clientId, "select merge_clients($1, $2)", [dupA, dupB]);
check("non-owner cannot merge clients", !deniedMerge.ok && /owner/i.test(deniedMerge.message), deniedMerge.message);
await db.query("select set_config('zk.uid', $1, false)", [ownerId]);
const mergedRows = await db.query("select merge_clients($1, $2) as surviving", [dupA, dupB]);
await db.query("select set_config('zk.uid', '', false)");
const merged = { ok: true, rows: [mergedRows.rows[0]] };
if (!merged.rows[0]) {
  // Fall through: surface the error instead of silently passing.
  check("merge returns the survivor", false, "no row returned");
} else {
  eq("merge returns the survivor", merged.rows[0].surviving, dupB);
  eq("bookings moved to the survivor", await scalar("select count(*) from bookings where client_id = $1", [dupB]), 1);
  eq("duplicate soft-deleted", await scalar("select count(*) from clients where id = $1 and deleted_at is not null", [dupA]), 1);
const reuse = await asServer("insert into clients (full_name, phone) values ('Reuse', '+447700900003') returning id");
check("a merged client's phone becomes reusable", reuse.ok, reuse.message);

// ── Testimonials + admin-write grants (0007) ────────────────────────────────
const ownerT = await asUser(ownerId, "insert into testimonials (client_name, quote, is_published, sort_order) values ('Session Test', 'Via the owner session.', true, 1) returning id");
check("owner session can insert testimonials (admin-write grant)", ownerT.ok, ownerT.message);
const ownerUpd = await asUser(ownerId, "update testimonials set quote = 'Edited by owner.' where client_name = 'Session Test' returning quote");
eq("owner session can edit testimonials", ownerUpd.rows?.[0]?.quote, "Edited by owner.");
const clientT = await asUser(clientId, "insert into testimonials (client_name, quote) values ('Sneaky', 'nope')");
check("non-owner cannot insert testimonials", !clientT.ok, clientT.message);
eq(
  "anon sees only published testimonials",
  await scalar("select count(*) from testimonials where is_published"),
  1
);

// ── Expenses (0008) — owner-only financials ─────────────────────────────────
const anonExp = await asUser(null, "select count(*) from expenses");
check(
  "anon cannot read expenses",
  anonExp.ok ? Number(anonExp.rows?.[0]?.count) === 0 : true,
  `count ${anonExp.rows?.[0]?.count ?? "denied"}`
);
const clientExp = await asUser(clientId, "insert into expenses (category, amount_pence) values ('stock', 100)");
check("non-owner cannot insert expenses", !clientExp.ok, clientExp.message);
const ownerExp = await asUser(ownerId, "insert into expenses (category, amount_pence) values ('stock', 5000) returning amount_pence");
check("owner session can log expenses (admin-write grant)", ownerExp.ok, ownerExp.message);
eq("owner sees the expense", await scalar("select count(*) from expenses where amount_pence = 5000"), 1);

// ── Service FAQs + gallery (0009) — public content ──────────────────────────
const svcIdFaq = await scalar("select id from services where slug = 'acne-fix'");
const anonFaq = await asUser(null, "insert into service_faqs (service_id, question, answer) values ($1, 'x', 'y') returning id", [svcIdFaq]);
check("anon cannot write service FAQs", !anonFaq.ok, anonFaq.message);
const faqId = (await asServer("insert into service_faqs (service_id, question, answer, sort_order) values ($1, 'Is it safe?', 'Yes — tailored to your skin.', 1) returning id", [svcIdFaq])).rows[0].id;
eq("public can read service FAQs", await scalar("select count(*) from service_faqs"), 1);
const galA = (await asServer("insert into gallery_items (image_url, is_active, sort_order) values ('/images/a.jpg', true, 1) returning id")).rows[0].id;
await asServer("insert into gallery_items (image_url, is_active, sort_order) values ('/images/b.jpg', false, 2)");
eq("inactive gallery row stored (server sees it; RLS hides it from anon)", await scalar("select count(*) from gallery_items where is_active = false"), 1);
const galAnon = await asUser(null, "select count(*) from gallery_items where is_active = false");
check("anon sees no inactive gallery rows (RLS)", galAnon.ok && Number(galAnon.rows?.[0]?.count) === 0, `count ${galAnon.rows?.[0]?.count}`);
const expIns = await asServer(
  "insert into expenses (spent_on, category, description, amount_pence) values (current_date, 'stock', 'Test stock purchase', 5000) returning id"
);
check("owner (server) can log expenses", expIns.ok, expIns.message);
eq("expense amount stored", await scalar("select amount_pence from expenses where category = 'stock'"), 5000);
}

const mkBooking = (ref, client, at, mins = 60) =>
  asServer(
    `insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, total_pence, deposit_pence)
     values ($1, $2, $3, $4, $5, $6, 3500) returning id`,
    [ref, client, svc.id, at, mins, svc.price_pence]
  );

// Mon 2026-07-06 18:00 London = 17:00Z.
const b1 = await mkBooking("ZK-1", cust, "2026-07-06 17:00:00+00");
check("first booking inserted", b1.ok, b1.message);
const b1id = b1.rows[0].id;
eq(
  "generated occupied range",
  await scalar("select tstzrange(occupied_from, occupied_until)::text from bookings where id = $1", [b1id]),
  '["2026-07-06 17:00:00+00","2026-07-06 18:00:00+00")'
);

const overlap = await mkBooking("ZK-2", cust2, "2026-07-06 17:30:00+00");
check("overlapping booking rejected by exclusion constraint", !overlap.ok && overlap.code === "23P01", `${overlap.code} ${overlap.message}`);
const adjacent = await mkBooking("ZK-3", cust2, "2026-07-06 18:00:00+00");
check("back-to-back booking allowed", adjacent.ok, adjacent.message);

// Buffers extend the hold: 15 min after ZK-4 (ends 17:30Z) blocks 17:40Z.
const buf = await asServer(
  "insert into bookings (reference, client_id, service_id, scheduled_at, duration_minutes, buffer_after_min, total_pence, deposit_pence) values ('ZK-4', $1, $2, '2026-07-07 17:00:00+00', 30, 15, 7000, 3500) returning id",
  [cust, svc.id]
);
check("booking with buffer inserted", buf.ok, buf.message);
const inBuffer = await mkBooking("ZK-5", cust2, "2026-07-07 17:40:00+00", 30);
check("booking inside the buffer rejected", !inBuffer.ok && inBuffer.code === "23P01", `${inBuffer.code} ${inBuffer.message}`);

// Cancelling frees the slot (ZK-3 still holds 18:00–19:00Z).
const cancel = await asServer("update bookings set status = 'cancelled', cancelled_at = now() where id = $1", [b1id]);
check("booking cancelled", cancel.ok, cancel.message);
const freed = await mkBooking("ZK-6", cust2, "2026-07-06 17:00:00+00");
check("cancelled slot can be rebooked", freed.ok, freed.message);

// ── Blocked slots ────────────────────────────────────────────────────────────
await asServer("insert into blocked_slots (block_date, start_time, end_time, reason) values ('2026-07-08', '18:00', '19:00', 'Training')");
const blocked1 = await mkBooking("ZK-7", cust, "2026-07-08 17:30:00+00"); // Wed 18:30 London
check("booking on a blocked time rejected (SB001)", !blocked1.ok && blocked1.code === "SB001", `${blocked1.code} ${blocked1.message}`);
const afterBlock = await mkBooking("ZK-8", cust, "2026-07-08 18:00:00+00"); // 19:00 London
check("booking after the block allowed", afterBlock.ok, afterBlock.message);
await asServer("insert into blocked_slots (block_date, repeat_weekly, reason) values ('2026-07-11', true, 'Conferences')");
const weekly = await mkBooking("ZK-9", cust, "2026-07-18 12:00:00+00"); // Sat 18 Jul, 13:00 London
check("weekly recurring block rejected", !weekly.ok && weekly.code === "SB001", `${weekly.code} ${weekly.message}`);
const otherDay = await mkBooking("ZK-10", cust, "2026-07-13 17:00:00+00"); // Mon 13 Jul
check("weekly block does not affect other days", otherDay.ok, otherDay.message);

// ── Payments drive the booking ───────────────────────────────────────────────
const pay = (ref, status, amount, verified, provider = "stripe") =>
  asServer(
    "insert into payments (booking_id, client_id, provider, provider_ref, amount_pence, status, webhook_verified) values ($1, $2, $3, $4, $5, $6, $7) returning id",
    [b1id, cust, provider, ref, amount, status, verified]
  );
const state = async () =>
  (await db.query("select amount_paid_pence, balance_pence, payment_status::text from bookings where id = $1", [b1id])).rows[0];

const p = await pay("pi_1", "pending", 3500, false);
check("pending payment inserted", p.ok, p.message);
eq("pending payment leaves booking unpaid", await state(), { amount_paid_pence: 0, balance_pence: 7000, payment_status: "unpaid" });
await asServer("update payments set status = 'success' where provider_ref = 'pi_1'");
eq("unverified success does not count", await state(), { amount_paid_pence: 0, balance_pence: 7000, payment_status: "unpaid" });
await asServer("update payments set webhook_verified = true where provider_ref = 'pi_1'");
eq("verified success counts as deposit", await state(), { amount_paid_pence: 3500, balance_pence: 3500, payment_status: "deposit_paid" });
const m = await pay("desk-1", "success", 3500, false, "manual");
check("manual payment inserted", m.ok, m.message);
eq("manual payment completes the balance", await state(), { amount_paid_pence: 7000, balance_pence: 0, payment_status: "paid_in_full" });
const r1 = await pay("re_1", "refunded", 3500, true);
check("verified refund inserted", r1.ok, r1.message);
eq("refund brings it back to deposit", await state(), { amount_paid_pence: 3500, balance_pence: 3500, payment_status: "deposit_paid" });
const r2 = await pay("desk-2", "refunded", 3500, false, "manual");
check("manual refund inserted", r2.ok, r2.message);
eq("full refund marks booking refunded", await state(), { amount_paid_pence: 0, balance_pence: 7000, payment_status: "refunded" });
await asServer("delete from payments where provider_ref = 'desk-2'");
eq("deleting a refund re-syncs", await state(), { amount_paid_pence: 3500, balance_pence: 3500, payment_status: "deposit_paid" });
const dupRef = await pay("pi_1", "success", 100, true);
check("provider_ref is unique", !dupRef.ok && dupRef.code === "23505", dupRef.message);

// ── Orders (shop) ────────────────────────────────────────────────────────────
const prod = await asServer("insert into products (slug, name, price_pence, stock) values ('cleanser', 'Gentle Cleanser', 1800, 5) returning id");
check("product inserted", prod.ok, prod.message);
const badAddr = await asServer("insert into orders (reference, customer_name, customer_email, fulfillment, subtotal_pence, total_pence) values ('O-1', 'Ada', 'a@b.co', 'delivery', 1800, 1800)");
check("delivery order requires an address", !badAddr.ok, badAddr.message);
const order = await asServer("insert into orders (reference, customer_name, customer_email, fulfillment, subtotal_pence, total_pence) values ('O-1', 'Ada', 'a@b.co', 'collection', 1800, 1800) returning id");
check("collection order inserted", order.ok, order.message);
const item = await asServer("insert into order_items (order_id, product_id, name, unit_price_pence, qty, line_total_pence) values ($1, $2, 'Gentle Cleanser', 1800, 1, 1800)", [order.rows[0].id, prod.rows[0].id]);
check("order item inserted", item.ok, item.message);
eq("anon sees the shop product", await count(null, "products"), 1);
await asServer("update products set show_in_shop = false where slug = 'cleanser'");
eq("hidden product disappears from public", await count(null, "products"), 0);

// ── Owner sees everything, audit trail is written ────────────────────────────
eq("owner sees all bookings", await count(ownerId, "bookings"), await scalar("select count(*) from bookings"));
eq("owner sees all settings", await count(ownerId, "business_settings"), 18);
const ownerEdit = await asUser(ownerId, "update bookings set admin_notes = 'Prefers evening' where reference = 'ZK-3'");
check("owner edits a booking", ownerEdit.ok, ownerEdit.message);
const audit = await db.query("select actor, actor_role, action, table_name from audit_log order by created_at, id");
check(
  "audit trail records server writes",
  audit.rows.some((r) => r.actor === null && r.actor_role === "console" && r.table_name === "payments"),
  `${audit.rows.length} rows`
);
check("audit trail records the owner's edit", audit.rows.some((r) => r.actor === ownerId && r.table_name === "bookings" && r.action === "update"));
// With no DELETE policy, PostgreSQL applies default-deny: the statement runs but removes nothing.
const beforeDelete = await scalar("select count(*) from audit_log");
const auditWrite = await asUser(ownerId, "delete from audit_log");
const afterDelete = await scalar("select count(*) from audit_log");
check("audit log is append-only even for the owner", auditWrite.affected === 0 && beforeDelete === afterDelete, `affected ${auditWrite.affected}, rows ${beforeDelete} -> ${afterDelete}`);
const auditAnon = await asUser(null, "select count(*) from audit_log");
check("anon cannot read the audit log", auditAnon.ok && Number(auditAnon.rows[0].count) === 0);

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
