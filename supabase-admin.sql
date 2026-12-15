-- run this once in supabase: sql editor > new query > run
-- it lets accounts listed in "admins" see, edit, approve and delete every submission.

create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;
drop policy if exists "admins can see themselves" on public.admins;
create policy "admins can see themselves" on public.admins for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

drop policy if exists "admins read all" on public.submissions;
create policy "admins read all" on public.submissions for select to authenticated using (public.is_admin());
drop policy if exists "admins update" on public.submissions;
create policy "admins update" on public.submissions for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins delete" on public.submissions;
create policy "admins delete" on public.submissions for delete to authenticated using (public.is_admin());
drop policy if exists "approved is public to signed in too" on public.submissions;
create policy "approved is public to signed in too" on public.submissions for select to authenticated using (approved = true);

drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- then make yourself an admin:
-- 1. authentication > users > add user > create new user (your email + a password, tick auto confirm)
-- 2. run this line with your email in it:
-- insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
