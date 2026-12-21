-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Safe to run again.

-- 1. Let the site's server (secret key = service_role) use the tables.
--    The public key (anon) and signed-in browsers (authenticated) get nothing.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

-- 2. Photo storage buckets.
--    "portfolio": public, for the photos on the public site.
--    "galleries": private, reachable only through short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio', 'portfolio', true, 52428800, array['image/jpeg', 'image/png', 'image/webp']),
  ('galleries', 'galleries', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'application/zip'])
on conflict (id) do nothing;
