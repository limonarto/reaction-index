-- run this once in supabase: sql editor > new query > run
-- visitors send suggestions through this function instead of writing to the table directly.
-- it skips posts that were already suggested and says how many were new,
-- without ever letting visitors read the list.

create or replace function public.suggest(posts jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare added integer;
begin
  if jsonb_typeof(posts) <> 'array' or jsonb_array_length(posts) > 300 then
    raise exception 'send between 1 and 300 links';
  end if;
  insert into public.suggestions (post_id, url)
  select p->>'post_id', p->>'url' from jsonb_array_elements(posts) p
  on conflict (post_id) do nothing;
  get diagnostics added = row_count;
  return added;
end $$;

revoke all on function public.suggest(jsonb) from public;
grant execute on function public.suggest(jsonb) to anon, authenticated;
