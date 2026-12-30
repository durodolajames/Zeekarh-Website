-- =============================================================================
-- Zeekarh Cosmetics — API role grants
-- Run after 0001_schema.sql and 0002_seed.sql (safe to re-run).
--
-- Why this file exists: row-level security decides WHO sees each row, but
-- Postgres also has a lower-level permission layer (GRANT privileges). On some
-- freshly provisioned Supabase projects the automatic grants to the
-- anon / authenticated / service_role roles are missing, and every API request
-- fails with "permission denied for table ..." (42501) before RLS is ever
-- consulted. This file restores them.
--
-- The grants are deliberately broad; the actual access rules are the RLS
-- policies from 0001: the public can read only the catalogues and the
-- whitelisted settings keys (every other table just returns nothing to them),
-- and the owner can do everything.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select on all tables in schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Future tables and sequences (created by the role running this file) get the
-- same treatment automatically.
alter default privileges in schema public
  grant select on tables to anon, authenticated;

alter default privileges in schema public
  grant all on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;
