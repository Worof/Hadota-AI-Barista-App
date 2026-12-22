-- 004: notifications (in-app + push), learning from everybody's ratings, answer feedback, and an editable knowledge base.
-- Run once in Supabase > SQL Editor, after schema.sql, 002 and 003. Safe to re-run.

-- ===== small private settings (push keys, function address). No policies = nobody but the server can read it =====
create table if not exists public.app_secrets (name text primary key, value text not null);
alter table public.app_secrets enable row level security;
revoke all on public.app_secrets from public, anon, authenticated;
insert into public.app_secrets (name, value) values ('hook_secret', encode(sha256((gen_random_uuid()::text || gen_random_uuid()::text)::bytea), 'hex')) on conflict do nothing;

-- ===== notifications =====
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor uuid references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('like','comment','reply','repost','join','joined','declined','table_post','update')),
  post_id uuid references public.posts(id) on delete cascade,
  table_id uuid references public.tables(id) on delete cascade,
  body text check (char_length(body) <= 200),
  n int not null default 1,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_mine on public.notifications (user_id, created_at desc);
create unique index if not exists notifications_one_like on public.notifications (user_id, post_id) where kind = 'like' and read_at is null;
alter table public.notifications enable row level security;
revoke insert, update on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
drop policy if exists "read my notifications" on public.notifications;
create policy "read my notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "mark my notifications" on public.notifications;
create policy "mark my notifications" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "delete my notifications" on public.notifications;
create policy "delete my notifications" on public.notifications for delete to authenticated using (user_id = auth.uid());

create table if not exists public.notification_prefs (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  muted text[] not null default '{}'
);
alter table public.notification_prefs enable row level security;
drop policy if exists "my prefs" on public.notification_prefs;
create policy "my prefs" on public.notification_prefs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- one place that creates them: never to yourself, never a muted kind
create or replace function public.notify(who uuid, by_whom uuid, what text, post uuid, tbl uuid, txt text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if who is null or who = by_whom then return; end if;
  if exists (select 1 from public.notification_prefs where user_id = who and what = any(muted)) then return; end if;
  insert into public.notifications (user_id, actor, kind, post_id, table_id, body) values (who, by_whom, what, post, tbl, left(txt, 160));
end $$;
revoke all on function public.notify(uuid, uuid, text, uuid, uuid, text) from public, anon, authenticated;

create or replace function public.notify_like() returns trigger language plpgsql security definer set search_path = public as $$
declare p public.posts;
begin
  select * into p from public.posts where id = new.post_id;
  if p.author = new.user_id then return null; end if;
  -- many likes on one post stay one line ("Sara and 4 others") until it is read, so nobody is flooded
  update public.notifications set actor = new.user_id, n = greatest(1, p.like_count), created_at = now()
    where user_id = p.author and post_id = p.id and kind = 'like' and read_at is null;
  if not found and not exists (select 1 from public.notifications where user_id = p.author and post_id = p.id and kind = 'like' and actor = new.user_id and created_at > now() - interval '1 day') then
    perform public.notify(p.author, new.user_id, 'like', p.id, p.table_id, p.body);
  end if;
  return null;
end $$;
drop trigger if exists notify_like on public.post_likes;
create trigger notify_like after insert on public.post_likes for each row execute function public.notify_like();

create or replace function public.notify_comment() returns trigger language plpgsql security definer set search_path = public as $$
declare p public.posts; u uuid;
begin
  select * into p from public.posts where id = new.post_id;
  perform public.notify(p.author, new.user_id, 'comment', p.id, p.table_id, new.body);
  -- others in the conversation, only while they may still read the post
  for u in select distinct c.user_id from public.post_comments c where c.post_id = p.id and c.user_id <> p.author and c.user_id <> new.user_id
      and (p.table_id is null or exists (select 1 from public.table_members m where m.table_id = p.table_id and m.user_id = c.user_id)) limit 30 loop
    perform public.notify(u, new.user_id, 'reply', p.id, p.table_id, new.body);
  end loop;
  return null;
end $$;
drop trigger if exists notify_comment on public.post_comments;
create trigger notify_comment after insert on public.post_comments for each row execute function public.notify_comment();

create or replace function public.notify_post() returns trigger language plpgsql security definer set search_path = public as $$
declare o public.posts; u uuid;
begin
  if new.repost_of is not null then
    select * into o from public.posts where id = new.repost_of;
    perform public.notify(o.author, new.author, 'repost', o.id, o.table_id, o.body);
  elsif new.table_id is not null then
    for u in select user_id from public.table_members where table_id = new.table_id loop
      perform public.notify(u, new.author, 'table_post', new.id, new.table_id, new.body);
    end loop;
  end if;
  return null;
end $$;
drop trigger if exists notify_post on public.posts;
create trigger notify_post after insert on public.posts for each row execute function public.notify_post();

create or replace function public.notify_request() returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid; name text;
begin
  select title into name from public.tables where id = new.table_id;
  if tg_op = 'INSERT' then
    for u in select user_id from public.table_members where table_id = new.table_id loop
      perform public.notify(u, new.user_id, 'join', null, new.table_id, name);
    end loop;
  elsif old.status = 'pending' and new.status in ('approved', 'rejected') then
    perform public.notify(new.user_id, null, case new.status when 'approved' then 'joined' else 'declined' end, null, new.table_id, name);
  end if;
  return null;
end $$;
drop trigger if exists notify_request on public.table_requests;
create trigger notify_request after insert or update on public.table_requests for each row execute function public.notify_request();

-- news about the app itself: insert one row here (Table Editor) and everybody gets it
create table if not exists public.app_updates (
  id bigint generated always as identity primary key,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
alter table public.app_updates enable row level security;
revoke all on public.app_updates from anon, authenticated;
create or replace function public.notify_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications (user_id, kind, body)
    select p.id, 'update', new.body from public.profiles p
    where not exists (select 1 from public.notification_prefs f where f.user_id = p.id and 'update' = any(f.muted));
  return null;
end $$;
drop trigger if exists notify_update on public.app_updates;
create trigger notify_update after insert on public.app_updates for each row execute function public.notify_update();

-- ===== push to phones (works when the app is closed). Needs the send-push function =====
create table if not exists public.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index if not exists push_mine on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "my devices" on public.push_subscriptions;
create policy "my devices" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "remove my device" on public.push_subscriptions;
create policy "remove my device" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());
revoke insert, update on public.push_subscriptions from anon, authenticated;
-- a shared phone: whoever signs in last owns the subscription, so the previous person's news never appears on it
create or replace function public.save_push(endpoint text, p256dh text, auth_key text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from public.push_subscriptions s where s.endpoint = save_push.endpoint;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values (save_push.endpoint, auth.uid(), save_push.p256dh, save_push.auth_key);
end $$;
revoke all on function public.save_push(text, text, text) from public, anon;
grant execute on function public.save_push(text, text, text) to authenticated;

do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net is not available: in-app notifications work, push does not'; end $$;
create or replace function public.push_notification() returns trigger language plpgsql security definer set search_path = public as $$
declare url text; key text;
begin
  select value into url from public.app_secrets where name = 'functions_url';
  if url is null or not exists (select 1 from public.push_subscriptions where user_id = new.user_id) then return null; end if;
  select value into key from public.app_secrets where name = 'hook_secret';
  perform net.http_post(url := url || '/send-push', body := jsonb_build_object('id', new.id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', key));
  return null;
exception when others then return null;   -- a push problem must never block a like or a comment
end $$;
drop trigger if exists push_notification on public.notifications;
create trigger push_notification after insert on public.notifications for each row execute function public.push_notification();

-- ===== learning from people =====
-- every rated blend, as the 12 numbers the learner uses. No text, no name.
create table if not exists public.recipe_ratings (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipe text not null check (char_length(recipe) <= 40),
  drink text check (char_length(drink) <= 40),
  roast text check (char_length(roast) <= 20),
  x real[] not null check (array_length(x, 1) = 12),
  reward real not null check (reward between -1 and 1),
  at timestamptz not null default now(),
  primary key (user_id, recipe)
);
alter table public.recipe_ratings enable row level security;
drop policy if exists "my ratings" on public.recipe_ratings;
create policy "my ratings" on public.recipe_ratings for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- what people like on average, as sums only (never one person's rows). Silent until 5 different people have rated.
create or replace function public.taste_prior() returns jsonb
language sql security definer stable set search_path = public as $$
  with r as (select user_id, x, reward, row_number() over (partition by user_id order by at desc) k from public.recipe_ratings),
       u as (select * from r where k <= 20)
  select case when (select count(distinct user_id) from u) < 5 then null else jsonb_build_object(
    'n', (select count(*) from u),
    'A', (select jsonb_agg(row order by i) from (select i, jsonb_agg(v order by j) as row from
            (select i, j, round(sum(x[i]::numeric * x[j]::numeric), 4) as v from u, generate_series(1, 12) i, generate_series(1, 12) j group by i, j) c group by i) m),
    'b', (select jsonb_agg(v order by i) from (select i, round(sum(x[i]::numeric * reward::numeric), 4) as v from u, generate_series(1, 12) i group by i) m)) end
$$;
revoke all on function public.taste_prior() from public, anon;
grant execute on function public.taste_prior() to authenticated;

-- thumbs up / down on answers. The question is stored only when the person votes.
create table if not exists public.answer_feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  question text not null check (char_length(question) <= 300),
  answer text not null check (char_length(answer) <= 1500),
  kb_id text check (char_length(kb_id) <= 40),
  expert text check (char_length(expert) <= 20),
  engine text not null check (engine in ('device', 'model')),
  vote int not null check (vote in (-1, 1))
);
alter table public.answer_feedback enable row level security;
drop policy if exists "give feedback" on public.answer_feedback;
create policy "give feedback" on public.answer_feedback for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "read my feedback" on public.answer_feedback;
create policy "read my feedback" on public.answer_feedback for select to authenticated using (user_id = auth.uid());

-- how much people trust each answer: a small push up or down for the attention scores, from 3 voters up
create or replace function public.answer_scores() returns table (kb_id text, bias real)
language sql security definer stable set search_path = public as $$
  select kb_id, (greatest(-1, least(1, sum(v)::numeric / (count(*) + 3))) * 0.9)::real
  from (select distinct on (user_id, kb_id, question) user_id, kb_id, vote as v from public.answer_feedback where kb_id is not null and engine = 'device' order by user_id, kb_id, question, at desc) d
  group by kb_id having count(distinct user_id) >= 3
$$;
revoke all on function public.answer_scores() from public, anon;
grant execute on function public.answer_scores() to authenticated;

-- preference pairs for tuning a model later (same question, a liked and a disliked answer). Server only.
create or replace view public.preference_pairs with (security_invoker = true) as
  select g.question, g.answer as chosen, b.answer as rejected, g.expert from public.answer_feedback g
  join public.answer_feedback b on b.question = g.question and b.vote = -1 and g.vote = 1 and b.answer <> g.answer;
revoke all on public.preference_pairs from anon, authenticated;

-- ===== knowledge base you can edit without publishing the app (005 fills it) =====
create table if not exists public.knowledge (
  id text primary key check (char_length(id) <= 40),
  expert text not null, section text not null default '', title text not null, keywords text not null default '',
  questions text[] not null default '{}', answer text not null, steps text[], sources jsonb not null default '[]',
  active boolean not null default true, updated_at timestamptz not null default now(), doc text not null default ''
);
create or replace function public.norm_ar(t text) returns text language sql immutable set search_path = public as $$
  select regexp_replace(translate(regexp_replace(lower(coalesce(t, '')), '[ً-ْـ]', '', 'g'), 'أإآىة', 'ااايه'), '\s+', ' ', 'g') $$;
create or replace function public.knowledge_doc() returns trigger language plpgsql set search_path = public as $$
begin new.doc := public.norm_ar(new.title || ' ' || new.keywords || ' ' || array_to_string(new.questions, ' ') || ' ' || new.answer); new.updated_at := now(); return new; end $$;
drop trigger if exists knowledge_doc on public.knowledge;
create trigger knowledge_doc before insert or update on public.knowledge for each row execute function public.knowledge_doc();
create index if not exists knowledge_fts on public.knowledge using gin (to_tsvector('simple', doc));
alter table public.knowledge enable row level security;
drop policy if exists "knowledge is public" on public.knowledge;
create policy "knowledge is public" on public.knowledge for select to anon, authenticated using (active);
revoke insert, update, delete on public.knowledge from anon, authenticated;
create or replace function public.search_knowledge(q text, k int default 5) returns table (id text, title text, answer text, rank real)
language sql stable set search_path = public as $$
  with t as (select string_agg(quote_literal(w) || case when char_length(w) > 2 then ':*' else '' end, ' | ') as q from (select distinct w from regexp_split_to_table(regexp_replace(public.norm_ar(q), '[^ء-يa-z0-9 ]', ' ', 'g'), ' ') w where char_length(w) > 1 and w <> all (array['ازاي','اعمل','ايه','ليه','في','من','علي','مع','ده','دي','او','لو','ال','عايز','قهوه','القهوه','للقهوه'])) s)
  select k.id, k.title, k.answer, ts_rank(setweight(to_tsvector('simple', public.norm_ar(k.title || ' ' || k.keywords || ' ' || array_to_string(k.questions, ' '))), 'A') || setweight(to_tsvector('simple', public.norm_ar(k.answer)), 'D'), to_tsquery('simple', t.q)) as rank
  from public.knowledge k, t where k.active and t.q is not null and to_tsvector('simple', k.doc) @@ to_tsquery('simple', t.q)
  order by rank desc limit least(greatest(search_knowledge.k, 1), 10)
$$;
grant execute on function public.search_knowledge(text, int) to anon, authenticated;

-- ===== fair use of the paid parts (chat model, voice): a daily limit per person =====
create table if not exists public.usage_quota (user_id uuid not null references auth.users(id) on delete cascade, day date not null default current_date, kind text not null, n int not null default 0, primary key (user_id, day, kind));
alter table public.usage_quota enable row level security;
revoke all on public.usage_quota from anon, authenticated;
create or replace function public.use_quota(what text, max_n int) returns boolean
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.usage_quota as u (user_id, kind, n) values (auth.uid(), what, 1)
    on conflict (user_id, day, kind) do update set n = u.n + 1 returning u.n into c;
  return c <= max_n;
end $$;
revoke all on function public.use_quota(text, int) from public, anon;
grant execute on function public.use_quota(text, int) to authenticated;

-- "delete my taste data" now covers the new tables too
create or replace function public.delete_my_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from public.user_data       where user_id = auth.uid();
  delete from public.events          where user_id = auth.uid();
  delete from public.feedback        where user_id = auth.uid();
  delete from public.recipe_ratings  where user_id = auth.uid();
  delete from public.answer_feedback where user_id = auth.uid();
end $$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;

-- internal functions are for triggers only: nobody may call them through the API (Supabase security advisor)
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype) loop
    begin execute 'revoke all on function ' || f.sig || ' from public, anon, authenticated'; exception when insufficient_privilege then null; end;
  end loop;
end $$;
