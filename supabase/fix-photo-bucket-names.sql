-- Run once in Supabase: SQL Editor → New query → paste → Run. Safe to run again.
--
-- Your photos table was created from an earlier version of schema.sql that
-- named the storage buckets 'public' and 'private' (from the Cloudflare R2
-- plan). The site now uses the Supabase Storage buckets 'portfolio' and
-- 'galleries', so the rule on that column needs the new names.

alter table public.photos drop constraint if exists photos_bucket_check;
alter table public.photos add constraint photos_bucket_check check (bucket in ('portfolio', 'galleries'));
