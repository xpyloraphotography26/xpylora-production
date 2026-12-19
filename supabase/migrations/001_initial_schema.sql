-- XPYLORA PRODUCTION — Initial PostgreSQL Schema & Default-Deny RLS Policies
-- Review carefully before running in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Staff Profiles & Access Approval (Owner-only approval)
create table if not exists public.team_access (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  display_name text not null default '',
  role text not null default 'staff' check (role in ('owner', 'admin', 'staff')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'revoked')),
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper functions (security definer, fixed search_path)
create or replace function public.is_approved_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.team_access
    where user_id = auth.uid() and status = 'approved'
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.team_access
    where user_id = auth.uid()
      and role = 'owner'
      and status = 'approved'
      and lower(email) = 'thirubaba67hi@gmail.com'
  );
$$;

-- 2. Bookings & Inquiries (PII — Staff only)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  client_name text not null,
  phone text not null,
  email text,
  event_type text not null,
  event_date date not null,
  start_time text default 'TBD',
  duration text default 'Full Day',
  location text not null,
  venue_type text,
  guest_count text,
  services jsonb not null default '[]'::jsonb,
  deliverables text,
  notes text,
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'confirmed', 'completed', 'cancelled')),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  received_date date not null default current_date,
  note text,
  added_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- 3. Availability Slots (Public endpoint returns only event_date, slot, status)
create table if not exists public.availability_slots (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  slot text not null check (slot in ('morning', 'evening', 'full_day')),
  status text not null default 'available' check (status in ('available', 'booked', 'tentative', 'unavailable')),
  private_note text,
  unique (event_date, slot)
);

-- 4. Public Content Tables (CRUD by staff, public reads published only)
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_si text not null default '',
  category text not null,
  image_url text not null,
  alt_text text not null default '',
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Wedding',
  platform text not null check (platform in ('youtube', 'facebook', 'tiktok', 'instagram')),
  url text not null check (url like 'https://%'),
  thumbnail_url text default '',
  event_date date,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_si text not null default '',
  description_en text not null default '',
  description_si text not null default '',
  highlight_tag text,
  image_url text,
  start_date date,
  end_date date,
  show_banner boolean not null default true,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.crew_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  title_en text not null,
  title_si text not null default '',
  roles text[] not null default '{}',
  bio_en text not null default '',
  bio_si text not null default '',
  photo_url text,
  phone text,
  instagram text,
  sort_order int not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  event_type text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null,
  source text not null default 'manual' check (source in ('invite', 'manual')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Quotations (Staff only)
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text unique not null,
  booking_id uuid references public.bookings(id) on delete set null,
  client_name text not null,
  client_phone text not null default '',
  event_type text not null,
  event_date date,
  venue text,
  coverage_hours text,
  version int not null default 1,
  status text not null default 'draft' check (status in ('draft', 'issued', 'confirmed')),
  valid_until date,
  discount numeric(12,2) not null default 0 check (discount >= 0),
  notes text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.quote_lines (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  description text not null,
  qty int not null default 1 check (qty > 0),
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0)
);

-- 6. Private Client Albums (Strictly private — PIN stored as salted slow hash ONLY)
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  client_name text not null,
  event_date date,
  pin_hash text not null, -- Argon2id/scrypt/PBKDF2 hash ONLY; never plaintext
  expiry_days int not null default 14,
  expires_at timestamptz not null,
  selection_cap int not null default 150,
  downloads_allowed boolean not null default true,
  selection_open boolean not null default true,
  status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
  created_at timestamptz not null default now()
);

create table if not exists public.album_assets (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id) on delete cascade,
  object_path text not null,
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.album_selections (
  album_id uuid not null references public.albums(id) on delete cascade,
  asset_id uuid not null references public.album_assets(id) on delete cascade,
  selected_at timestamptz not null default now(),
  primary key (album_id, asset_id)
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  target_table text,
  target_id text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (default deny) on ALL tables
alter table public.team_access enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.availability_slots enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.videos enable row level security;
alter table public.offers enable row level security;
alter table public.crew_profiles enable row level security;
alter table public.reviews enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_lines enable row level security;
alter table public.albums enable row level security;
alter table public.album_assets enable row level security;
alter table public.album_selections enable row level security;
alter table public.audit_log enable row level security;

-- Policies: Team Access (Owner-only mutations)
create policy "owner_manage_team" on public.team_access for all using (public.is_owner()) with check (public.is_owner());
create policy "staff_read_own_access" on public.team_access for select using (user_id = auth.uid());

-- Policies: Bookings, Payments, Quotes, Albums, Audit (Approved staff only)
create policy "staff_bookings" on public.bookings for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_payments" on public.payments for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_quotes" on public.quotes for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_quote_lines" on public.quote_lines for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_albums" on public.albums for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_album_assets" on public.album_assets for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_album_selections" on public.album_selections for all using (public.is_approved_staff()) with check (public.is_approved_staff());
create policy "staff_audit_read" on public.audit_log for select using (public.is_approved_staff());

-- Policies: Public Read (Published items only) + Staff Full CRUD
create policy "public_portfolio_read" on public.portfolio_items for select using (published = true);
create policy "staff_portfolio_all" on public.portfolio_items for all using (public.is_approved_staff()) with check (public.is_approved_staff());

create policy "public_videos_read" on public.videos for select using (published = true);
create policy "staff_videos_all" on public.videos for all using (public.is_approved_staff()) with check (public.is_approved_staff());

create policy "public_offers_read" on public.offers for select using (published = true and (end_date is null or end_date >= current_date));
create policy "staff_offers_all" on public.offers for all using (public.is_approved_staff()) with check (public.is_approved_staff());

create policy "public_crew_read" on public.crew_profiles for select using (published = true);
create policy "staff_crew_all" on public.crew_profiles for all using (public.is_approved_staff()) with check (public.is_approved_staff());

create policy "public_reviews_read" on public.reviews for select using (approved = true);
create policy "staff_reviews_all" on public.reviews for all using (public.is_approved_staff()) with check (public.is_approved_staff());

-- Public availability: NEVER expose private_note directly; serve via /api/public/availability or a view
create policy "staff_availability_all" on public.availability_slots for all using (public.is_approved_staff()) with check (public.is_approved_staff());

-- Safe public view for availability without private_note
create or replace view public.public_availability as
  select event_date, slot, status from public.availability_slots;
grant select on public.public_availability to anon, authenticated;

-- Storage buckets (create in Supabase Storage UI or via SQL):
-- 1) 'portfolio-public'  (PUBLIC = true)  -> compressed public portfolio/crew/site media ONLY
-- 2) 'inquiry-files'     (PUBLIC = false) -> strictly private client inquiry attachments
-- 3) 'client-albums'     (PUBLIC = false) -> strictly private album photos (short-lived signed URLs only)
