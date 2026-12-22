-- Flex Media database schema.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
--
-- Security model: row-level security is ON for every table and there are no
-- policies, so the browser (publishable key) can read nothing. Only the site's
-- server, using the secret key, reads and writes. Supabase Auth is used only to
-- sign the admin in.

create extension if not exists pgcrypto;

-- Every stored photo: portfolio and client galleries alike.
-- Keys are paths inside the Supabase Storage buckets ("portfolio" or "galleries");
-- URLs are built by the server.
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  bucket text not null check (bucket in ('portfolio', 'galleries')),
  alt text not null default '',
  width int not null check (width > 0),
  height int not null check (height > 0),
  thumb_key text not null,          -- ~600px long edge
  web_key text not null,            -- ~2048px long edge
  original_key text not null,       -- untouched upload
  web_size_bytes bigint not null default 0,
  original_size_bytes bigint not null default 0,
  blur_data_url text,               -- tiny inline preview
  created_at timestamptz not null default now()
);

create table public.categories (
  slug text primary key,
  name text not null,
  intro text not null default '',
  sort int not null default 0,
  cover_photo_id uuid references public.photos (id) on delete set null,
  hover_photo_id uuid references public.photos (id) on delete set null,
  includes text[] not null default '{}',
  price_from_naira int
);

create table public.portfolio_photos (
  photo_id uuid primary key references public.photos (id) on delete cascade,
  category_slug text not null references public.categories (slug) on delete cascade,
  sort int not null default 0
);
create index portfolio_photos_category_idx on public.portfolio_photos (category_slug, sort);

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  client_name text not null,
  event_name text not null,
  event_date date not null,
  cover_photo_id uuid references public.photos (id) on delete set null,
  expires_at timestamptz not null,
  pin_hash text not null,           -- "scrypt$salt$hash", never the PIN itself
  published boolean not null default false,
  zip_key text,
  zip_size_bytes bigint,
  web_zip_key text,
  web_zip_size_bytes bigint,
  review_given_at timestamptz,      -- set when the client sends their review; unlocks downloads
  created_at timestamptz not null default now()
);

create table public.gallery_photos (
  gallery_id uuid not null references public.galleries (id) on delete cascade,
  photo_id uuid not null references public.photos (id) on delete cascade,
  sort int not null default 0,
  primary key (gallery_id, photo_id)
);
create index gallery_photos_sort_idx on public.gallery_photos (gallery_id, sort);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  rating int not null check (rating between 1 and 5),
  quote text not null,
  tags text[] not null default '{}',
  project_count int,
  client_since date,
  published boolean not null default false,
  sort int not null default 0,
  gallery_id uuid references public.galleries (id) on delete set null, -- sent from a client gallery
  share_ok boolean not null default true, -- the client agreed to it being shown on the site
  created_at timestamptz not null default now()
);

create table public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  whatsapp text not null,
  email text,
  service text not null,
  shoot_date date,
  location text,
  notes text,
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'closed')),
  created_at timestamptz not null default now()
);

-- Wrong-PIN attempts, for rate limiting (about 10 per 15 minutes).
create table public.pin_attempts (
  id bigint generated always as identity primary key,
  gallery_slug text not null,
  ip text not null,
  created_at timestamptz not null default now()
);
create index pin_attempts_lookup_idx on public.pin_attempts (gallery_slug, ip, created_at);

-- Only the server (secret key = service_role) may use the tables. New Supabase
-- projects don't grant this automatically.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Lock everything down: no policies means no access except the secret key.
alter table public.photos enable row level security;
alter table public.categories enable row level security;
alter table public.portfolio_photos enable row level security;
alter table public.galleries enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.reviews enable row level security;
alter table public.booking_requests enable row level security;
alter table public.pin_attempts enable row level security;

-- The four kinds of shoot.
insert into public.categories (slug, name, intro, sort, includes) values
  ('weddings-events', 'Weddings & Events', 'Traditional and white weddings, engagements, birthdays and celebrations, from the first look to the last dance.', 1,
    array['Coverage for the hours you choose', 'Every good frame, edited', 'A private online gallery to view and download']),
  ('portraits-fashion', 'Portraits & Fashion', 'Personal portraits, birthday shoots, lookbooks and editorials, in studio or on location.', 2,
    array['Studio or location session', 'Help with posing and styling', 'Edited photos in a private gallery']),
  ('convocation-graduation', 'Convocation & Graduation', 'Convocation day, matriculation and graduation portraits, alone or with the people who got you there.', 3,
    array['Campus or studio session', 'Solo, family and friends shots', 'Edited photos in a private gallery']),
  ('corporate-product', 'Corporate & Product', 'Team headshots, company events, and product photos for your shop, menu or catalogue.', 4,
    array['Headshots, events or product sets', 'Images sized for web and print', 'Delivered in a private gallery']);

-- ---- Photo storage (Supabase Storage) -------------------------------------
-- "portfolio": public, for the photos on the public site.
-- "galleries": private, for client galleries. Files are only reachable through
-- short-lived signed links the server creates after the PIN check.
-- Storage has row-level security on by default and these buckets get no
-- policies, so only the server (secret key) can list, upload or delete;
-- the admin's browser uploads through one-time signed upload links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio', 'portfolio', true, 52428800, array['image/jpeg', 'image/png', 'image/webp']),
  ('galleries', 'galleries', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'application/zip'])
on conflict (id) do nothing;
