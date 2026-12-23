-- 010: report and block, limits on flooding, "people with your taste", and deleting the account. Run once, after 009. Safe to re-run.

create or replace function public.is_owner() returns boolean language sql security definer stable set search_path = public as $$ select exists (select 1 from public.app_owners where user_id = auth.uid()) $$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- ===== blocking: I no longer see that person, and nothing they do reaches me =====
create table if not exists public.blocks (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked), check (user_id <> blocked)
);
alter table public.blocks enable row level security;
drop policy if exists "my blocks" on public.blocks;
create policy "my blocks" on public.blocks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== hidden = three different people reported it; it waits for the owner. Only its writer still sees it =====
alter table public.posts add column if not exists hidden boolean not null default false;
alter table public.post_comments add column if not exists hidden boolean not null default false;
alter table public.messages add column if not exists hidden boolean not null default false;
create or replace function public.not_hidden() returns trigger language plpgsql set search_path = public as $$ begin new.hidden := false; return new; end $$;
do $$ declare t text; who text; begin
  foreach t in array array['posts', 'post_comments', 'messages'] loop
    who := case t when 'posts' then 'author' else 'user_id' end;
    execute format('drop trigger if exists before_not_hidden on public.%I', t);
    execute format('create trigger before_not_hidden before insert on public.%I for each row execute function public.not_hidden()', t);
    execute format('drop policy if exists "not hidden, not blocked" on public.%I', t);
    execute format('create policy "not hidden, not blocked" on public.%1$I as restrictive for select to authenticated using (%1$I.%2$I = auth.uid() or (not %1$I.hidden and not exists (select 1 from public.blocks b where b.user_id = auth.uid() and b.blocked = %1$I.%2$I)))', t, who);
  end loop;
end $$;

create or replace function public.notify(who uuid, by_whom uuid, what text, post uuid, tbl uuid, txt text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or who = by_whom then return; end if;
  if exists (select 1 from public.blocks where user_id = who and blocked = by_whom) then return; end if;
  if exists (select 1 from public.notification_prefs where user_id = who and what = any(muted)) then return; end if;
  insert into public.notifications (user_id, actor, kind, post_id, table_id, body) values (who, by_whom, what, post, tbl, left(txt, 160));
end $$;
revoke all on function public.notify(uuid, uuid, text, uuid, uuid, text) from public, anon, authenticated;
-- likes keep their own line, so they get the same rule
create or replace function public.no_blocked_actor() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.blocks where user_id = new.user_id and blocked = new.actor) then return null; end if;
  return new;
end $$;
drop trigger if exists before_notification on public.notifications;
create trigger before_notification before insert on public.notifications for each row execute function public.no_blocked_actor();

-- ===== reports =====
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('post', 'comment', 'message')),
  target text not null check (char_length(target) <= 40),
  author uuid references public.profiles(id) on delete cascade,
  body text not null default '',
  reason text not null check (reason in ('spam', 'abuse', 'sexual', 'danger', 'other')),
  at timestamptz not null default now(),
  done text check (done in ('removed', 'kept')),
  unique (reporter, kind, target)
);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
create or replace function public.report_content(kind text, target text, reason text) returns boolean
language plpgsql security definer set search_path = public as $$
declare a uuid; b text; many int;
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  -- only what the person can really see
  if report_content.kind = 'post' then select p.author, p.body into a, b from public.posts p where p.id::text = report_content.target and (p.table_id is null or public.is_member(p.table_id));
  elsif report_content.kind = 'comment' then select c.user_id, c.body into a, b from public.post_comments c join public.posts p on p.id = c.post_id where c.id::text = report_content.target and (p.table_id is null or public.is_member(p.table_id));
  elsif report_content.kind = 'message' then select m.user_id, m.body into a, b from public.messages m where m.id::text = report_content.target and public.is_member(m.table_id); end if;
  if a is null or a = auth.uid() then return false; end if;
  if not public.use_quota('report', 20) then return false; end if;
  insert into public.reports (reporter, kind, target, author, body, reason) values (auth.uid(), report_content.kind, report_content.target, a, left(coalesce(b, ''), 500), report_content.reason) on conflict do nothing;
  select count(distinct r.reporter) into many from public.reports r where r.kind = report_content.kind and r.target = report_content.target and r.done is null;
  if many >= 3 and not exists (select 1 from public.reports r where r.kind = report_content.kind and r.target = report_content.target and r.done = 'kept') then
    if report_content.kind = 'post' then update public.posts set hidden = true where id::text = report_content.target;
    elsif report_content.kind = 'comment' then update public.post_comments set hidden = true where id::text = report_content.target;
    else update public.messages set hidden = true where id::text = report_content.target; end if;
  end if;
  return true;
end $$;
revoke all on function public.report_content(text, text, text) from public, anon;
grant execute on function public.report_content(text, text, text) to authenticated;

-- the owner decides: remove it, or keep it (and later reports cannot hide it again). Gives back the photo's address, so it can be deleted too
create table if not exists public.media_trash (path text primary key, at timestamptz not null default now());
alter table public.media_trash enable row level security;
revoke all on public.media_trash from anon, authenticated;
create or replace function public.in_trash(p text) returns boolean language sql security definer stable set search_path = public as $$ select exists (select 1 from public.media_trash where path = p) $$;
revoke all on function public.in_trash(text) from public, anon;
grant execute on function public.in_trash(text) to authenticated;
create or replace function public.owner_moderate(kind text, target text, remove boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare m text; t uuid;
begin
  if not public.is_owner() then raise exception 'not-owner'; end if;
  if remove then
    if owner_moderate.kind = 'post' then
      delete from public.posts where id::text = owner_moderate.target returning media_path, table_id into m, t;
      if m is not null then insert into public.media_trash (path) values (m) on conflict do nothing; end if;
    elsif owner_moderate.kind = 'comment' then delete from public.post_comments where id::text = owner_moderate.target;
    else delete from public.messages where id::text = owner_moderate.target; end if;
  else
    if owner_moderate.kind = 'post' then update public.posts set hidden = false where id::text = owner_moderate.target;
    elsif owner_moderate.kind = 'comment' then update public.post_comments set hidden = false where id::text = owner_moderate.target;
    else update public.messages set hidden = false where id::text = owner_moderate.target; end if;
  end if;
  update public.reports r set done = case when remove then 'removed' else 'kept' end where r.kind = owner_moderate.kind and r.target = owner_moderate.target;
  return jsonb_build_object('media', m, 'private', t is not null);
end $$;
revoke all on function public.owner_moderate(text, text, boolean) from public, anon;
grant execute on function public.owner_moderate(text, text, boolean) to authenticated;
drop policy if exists "owner sees removed media" on storage.objects;
create policy "owner sees removed media" on storage.objects for select to authenticated using (bucket_id in ('media', 'media-private') and public.is_owner() and public.in_trash(name));
drop policy if exists "owner deletes removed media" on storage.objects;
create policy "owner deletes removed media" on storage.objects for delete to authenticated using (bucket_id in ('media', 'media-private') and public.is_owner() and public.in_trash(name));

create or replace function public.owner_report() returns jsonb
language plpgsql security definer stable set search_path = public as $$
begin
  if not public.is_owner() then return null; end if;
  return jsonb_build_object(
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('kind', g.kind, 'target', g.target, 'body', g.body, 'name', g.name, 'n', g.n, 'reasons', g.reasons, 'at', g.at) order by g.n desc, g.at desc), '[]') from
      (select r.kind, r.target, max(r.body) as body, max(p.name) as name, count(*) as n, array_agg(distinct r.reason) as reasons, max(r.at) as at from public.reports r left join public.profiles p on p.id = r.author where r.done is null group by r.kind, r.target order by count(*) desc limit 30) g),
    'errors', (select coalesce(jsonb_agg(to_jsonb(e) - 'id' order by e.last_at desc), '[]') from (select * from public.app_errors order by last_at desc limit 30) e),
    'votes', (select jsonb_build_object('up', count(*) filter (where vote = 1), 'down', count(*) filter (where vote = -1)) from public.answer_feedback where at > now() - interval '30 days'),
    'down', (select coalesce(jsonb_agg(jsonb_build_object('at', d.at, 'q', d.question, 'a', left(d.answer, 240), 'why', d.why, 'engine', d.engine) order by d.at desc), '[]') from (select * from public.answer_feedback where vote = -1 order by at desc limit 30) d),
    'ratings', (select jsonb_build_object('n', count(*), 'people', count(distinct user_id), 'avg', round(avg(reward)::numeric, 2)) from public.recipe_ratings),
    'chats', (select coalesce(sum(n), 0) from public.usage_quota where kind = 'chat' and day > current_date - 7),
    'people', (select count(*) from public.profiles));
end $$;
revoke all on function public.owner_report() from public, anon;
grant execute on function public.owner_report() to authenticated;

-- ===== nobody can flood the place. The words "rate limit" are what the app turns into "wait a minute" =====
create or replace function public.slow_down() returns trigger language plpgsql security definer set search_path = public as $$
declare c int;
begin
  if auth.uid() is null then return new; end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 minute''', tg_table_name, tg_argv[0]) into c using auth.uid();
  if c >= tg_argv[1]::int then raise exception 'rate limit'; end if;
  return new;
end $$;
drop trigger if exists before_slow on public.posts;
create trigger before_slow before insert on public.posts for each row execute function public.slow_down('author', '5');
drop trigger if exists before_slow on public.post_comments;
create trigger before_slow before insert on public.post_comments for each row execute function public.slow_down('user_id', '10');
drop trigger if exists before_slow on public.messages;
create trigger before_slow before insert on public.messages for each row execute function public.slow_down('user_id', '20');
drop trigger if exists before_slow on public.tables;
create trigger before_slow before insert on public.tables for each row execute function public.slow_down('host', '3');

-- ===== "people with your taste liked": drinks only, never who. Silent below 10 raters, and a drink needs 3 different people =====
create or replace function public.people_like_me() returns table (drink text, n int)
language sql security definer stable set search_path = public as $$
  with liked as (select user_id, x from public.recipe_ratings where reward > 0),
       who as (select user_id from liked group by user_id having count(*) >= 3),
       c as (select l.user_id, u.i, avg(u.v) as v from liked l join who using (user_id), unnest(l.x) with ordinality u(v, i) group by l.user_id, u.i),
       near as (select o.user_id from c o join c m on m.i = o.i and m.user_id = auth.uid() where o.user_id <> auth.uid() group by o.user_id order by sum((o.v - m.v) ^ 2) limit 10)
  select r.drink, count(distinct r.user_id)::int from public.recipe_ratings r join near using (user_id)
  where r.reward >= 0.5 and r.drink is not null and (select count(distinct user_id) from public.recipe_ratings) >= 10
    and not exists (select 1 from public.recipe_ratings mine where mine.user_id = auth.uid() and mine.drink = r.drink)
  group by r.drink having count(distinct r.user_id) >= 3 order by 2 desc, 1 limit 3
$$;
revoke all on function public.people_like_me() from public, anon;
grant execute on function public.people_like_me() to authenticated;

-- ===== deleting the account and everything that hangs on it. The app deletes the person's photos first =====
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke all on function public.not_hidden(), public.no_blocked_actor(), public.slow_down() from public, anon, authenticated;
