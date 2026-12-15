-- run this once in supabase: sql editor > new query > run
-- suggested x posts: anyone can add, only admins can see, change or remove them.

create table if not exists public.suggestions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  post_id text not null unique check (post_id ~ '^[0-9]{5,25}$'),
  url text not null check (url ~ '^https://x\.com/[A-Za-z0-9_]{1,15}/status/[0-9]{5,25}$'),
  status text not null default 'new' check (status in ('new', 'picked', 'skipped'))
);
alter table public.suggestions enable row level security;

drop policy if exists "anyone can suggest" on public.suggestions;
create policy "anyone can suggest" on public.suggestions for insert to anon, authenticated with check (status = 'new');

-- only admins can see the list. visitors can send links but never read them back.
drop policy if exists "anyone can read suggestions" on public.suggestions;
drop policy if exists "admins read suggestions" on public.suggestions;
create policy "admins read suggestions" on public.suggestions for select to authenticated using (public.is_admin());

drop policy if exists "admins change suggestions" on public.suggestions;
create policy "admins change suggestions" on public.suggestions for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins remove suggestions" on public.suggestions;
create policy "admins remove suggestions" on public.suggestions for delete to authenticated using (public.is_admin());
