-- Reviews from client galleries. Run once in Supabase:
-- Dashboard → SQL Editor → New query → paste → Run. Safe to run twice.
--
-- A client must leave a review before their gallery's downloads unlock.
-- One review per gallery unlocks it for everyone with the link and PIN.

-- When the gallery's review was sent. Downloads stay unlocked even if you
-- later delete the review itself.
alter table public.galleries
  add column if not exists review_given_at timestamptz;

-- Which gallery a review came from (empty for reviews you add yourself), and
-- whether the client agreed to it being shown on the website.
alter table public.reviews
  add column if not exists gallery_id uuid references public.galleries (id) on delete set null,
  add column if not exists share_ok boolean not null default true;
