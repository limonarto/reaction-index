-- run this once in supabase: sql editor > new query > run
-- lets admins upload the library's files (into media/lib/) from the editor,
-- and limits visitors to uploading only new submission files.

drop policy if exists "anyone can upload media" on storage.objects;
create policy "anyone can upload media" on storage.objects
  for insert to anon
  with check (bucket_id = 'media' and name ~ '^[0-9a-f-]{36}\.(png|jpg|gif|webp|mp4|webm|mov)$');

drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "admins update media" on storage.objects;
create policy "admins update media" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());

-- clips can be bigger than pics: raise the bucket's per-file limit to 50 MB
update storage.buckets set file_size_limit = 52428800 where id = 'media';
