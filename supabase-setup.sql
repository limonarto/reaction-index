-- paste this into supabase: sql editor > new query > run
-- it makes a submissions table and a public "media" bucket.
-- visitors can only add unapproved submissions and only read approved ones.

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 90),
  who text check (char_length(who) <= 60),
  tags text[] default '{}' check (cardinality(tags) <= 12),
  use text check (char_length(use) <= 160),
  src text check (src = '' or src ~ '^https://'),
  file text not null check (file ~ '^[0-9a-f-]{36}\.(png|jpg|gif|webp|mp4|webm|mov)$'),
  approved boolean not null default false
);
alter table public.submissions enable row level security;

drop policy if exists "anyone can submit" on public.submissions;
create policy "anyone can submit" on public.submissions
  for insert to anon with check (approved = false);

drop policy if exists "anyone can read approved" on public.submissions;
create policy "anyone can read approved" on public.submissions
  for select to anon using (approved = true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 33554432,
  array['image/png','image/jpeg','image/gif','image/webp','video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

drop policy if exists "anyone can upload media" on storage.objects;
create policy "anyone can upload media" on storage.objects
  for insert to anon with check (bucket_id = 'media');
