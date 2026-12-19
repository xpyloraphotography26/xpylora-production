-- XPYLORA PRODUCTION v7 Upgrade Migration
-- Run once in Supabase SQL Editor

-- 1. Storage bucket for direct Admin uploads (studio-media)
insert into storage.buckets (id, name, public)
values ('studio-media', 'studio-media', true)
on conflict (id) do nothing;

-- Allow public read on studio-media
create policy if not exists "Public read studio-media"
on storage.objects for select
using (bucket_id = 'studio-media');

-- Allow authenticated staff to upload/delete in studio-media
create policy if not exists "Authenticated manage studio-media"
on storage.objects for all
to authenticated
using (bucket_id = 'studio-media')
with check (bucket_id = 'studio-media');

-- 2. One-time Verified Review Invite Tokens
create table if not exists public.review_invites (
  id uuid primary key default gen_random_uuid(),
  token text unique not null,
  client_name text not null,
  phone text not null,
  event_type text not null default 'Wedding',
  venue text,
  used boolean not null default false,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

alter table public.review_invites enable row level security;

create policy if not exists "Authenticated manage review_invites"
on public.review_invites for all
to authenticated
using (true)
with check (true);
