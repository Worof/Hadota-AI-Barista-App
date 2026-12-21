-- 003: counters that cannot be faked, deleting reposted posts, deleting media files, and "delete my taste data".
-- Run once in Supabase > SQL Editor, after schema.sql and 002. Safe to re-run.

-- ===== counters always start at zero; only the triggers may change them =====
create or replace function public.zero_post_counters() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.like_count := 0; new.comment_count := 0; new.repost_count := 0; new.created_at := now();
  return new;
end $$;
drop trigger if exists before_post_counters on public.posts;
create trigger before_post_counters before insert on public.posts for each row execute function public.zero_post_counters();

create or replace function public.zero_table_counter() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.members_n := 0; return new; end $$;
drop trigger if exists before_table_counter on public.tables;
create trigger before_table_counter before insert on public.tables for each row execute function public.zero_table_counter();

-- repair any counter that is already wrong
update public.posts p set
  like_count    = (select count(*) from public.post_likes l where l.post_id = p.id),
  comment_count = (select count(*) from public.post_comments c where c.post_id = p.id),
  repost_count  = (select count(*) from public.posts r where r.repost_of = p.id);
update public.tables t set members_n = (select count(*) from public.table_members m where m.table_id = t.id);

-- ===== deleting a post that was reposted =====
-- "on delete set null" left an empty repost, which breaks the not-empty check and blocked the delete.
-- A repost has no text of its own, so it goes away together with the original.
alter table public.posts drop constraint if exists posts_repost_of_fkey;
alter table public.posts add constraint posts_repost_of_fkey
  foreign key (repost_of) references public.posts(id) on delete cascade;

-- ===== media files: the owner can delete their own (Storage needs SELECT as well as DELETE for that) =====
drop policy if exists "see own public media" on storage.objects;
create policy "see own public media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "see own private media" on storage.objects;
create policy "see own private media" on storage.objects for select to authenticated
  using (bucket_id = 'media-private' and (storage.foldername(name))[2] = auth.uid()::text);
drop policy if exists "delete own private media" on storage.objects;
create policy "delete own private media" on storage.objects for delete to authenticated
  using (bucket_id = 'media-private' and (storage.foldername(name))[2] = auth.uid()::text);

-- ===== "delete my recipes and taste data": the caller's rows only =====
-- Community posts, comments, tables and the account itself are not touched.
create or replace function public.delete_my_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from public.user_data where user_id = auth.uid();
  delete from public.events    where user_id = auth.uid();
  delete from public.feedback  where user_id = auth.uid();
end $$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
