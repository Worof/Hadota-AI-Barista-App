-- 009: error reports, "why" on a thumbs down, a reminder to rate the cup, and the owner's page. Run once, after 008. Safe to re-run.

-- ===== errors on people's phones. One line per problem with a counter; no name, no account, nothing they typed =====
create table if not exists public.app_errors (
  id text primary key check (char_length(id) = 32),
  message text not null check (char_length(message) <= 300),
  place text not null default '' check (char_length(place) <= 300),
  page text not null default '' check (char_length(page) <= 40),
  version text not null default '' check (char_length(version) <= 20),
  browser text not null default '' check (char_length(browser) <= 60),
  n int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
alter table public.app_errors enable row level security;
revoke all on public.app_errors from anon, authenticated;
create or replace function public.report_error(message text, place text default '', page text default '', version text default '', browser text default '') returns void
language plpgsql security definer set search_path = public as $$
declare m text := left(coalesce(nullif(trim(report_error.message), ''), '?'), 300); p text := left(coalesce(report_error.place, ''), 300); v text := left(coalesce(report_error.version, ''), 20); k text;
begin
  k := md5(m || '|' || p || '|' || v);
  update public.app_errors e set n = e.n + 1, last_at = now(), page = left(coalesce(report_error.page, ''), 40), browser = left(coalesce(report_error.browser, ''), 60) where e.id = k;
  -- anybody can call this, so it can never grow past 300 lines
  if not found and (select count(*) from public.app_errors) < 300 then
    insert into public.app_errors (id, message, place, page, version, browser) values (k, m, p, left(coalesce(report_error.page, ''), 40), v, left(coalesce(report_error.browser, ''), 60)) on conflict do nothing;
  end if;
end $$;
revoke all on function public.report_error(text, text, text, text, text) from public;
grant execute on function public.report_error(text, text, text, text, text) to anon, authenticated;

-- ===== why an answer was not good =====
alter table public.answer_feedback add column if not exists why text;
alter table public.answer_feedback drop constraint if exists answer_feedback_why_check;
alter table public.answer_feedback add constraint answer_feedback_why_check check (why in ('wrong', 'missed', 'short', 'long'));
revoke update on public.answer_feedback from anon, authenticated;
grant update (why) on public.answer_feedback to authenticated;
drop policy if exists "say why" on public.answer_feedback;
create policy "say why" on public.answer_feedback for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===== "how was your coffee?" =====
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('like','comment','reply','repost','join','joined','declined','table_post','update','rate'));
create table if not exists public.rate_reminders (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  recipe text not null check (char_length(recipe) <= 40),
  title text not null check (char_length(title) <= 120),
  due_at timestamptz not null
);
alter table public.rate_reminders enable row level security;
revoke all on public.rate_reminders from anon, authenticated;
-- the wait is counted here, and nobody is woken up: what falls between 11pm and 9am in Cairo waits for 10am
create or replace function public.polite_time(t timestamptz) returns timestamptz language sql stable set search_path = public as $$
  select case when extract(hour from l) >= 23 then (date_trunc('day', l) + interval '1 day 10 hours') at time zone 'Africa/Cairo'
              when extract(hour from l) < 9 then (date_trunc('day', l) + interval '10 hours') at time zone 'Africa/Cairo' else t end
  from (select t at time zone 'Africa/Cairo' as l) x
$$;
revoke all on function public.polite_time(timestamptz) from public, anon, authenticated;
create or replace function public.remind_rating(recipe text, title text, minutes int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  insert into public.rate_reminders as r (user_id, recipe, title, due_at)
    values (auth.uid(), left(remind_rating.recipe, 40), left(remind_rating.title, 120), public.polite_time(now() + make_interval(mins => greatest(5, least(1440, remind_rating.minutes)))))
    on conflict (user_id) do update set recipe = excluded.recipe, title = excluded.title, due_at = excluded.due_at;
end $$;
create or replace function public.cancel_reminder(recipe text) returns void language sql security definer set search_path = public as $$
  delete from public.rate_reminders r where r.user_id = auth.uid() and r.recipe = cancel_reminder.recipe
$$;
revoke all on function public.remind_rating(text, text, int), public.cancel_reminder(text) from public, anon;
grant execute on function public.remind_rating(text, text, int), public.cancel_reminder(text) to authenticated;
-- one reminder a day at most, for the last cup only
create or replace function public.send_due_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare r record; sent int := 0;
begin
  for r in delete from public.rate_reminders where due_at <= now() returning user_id, title loop
    if not exists (select 1 from public.notifications where user_id = r.user_id and kind = 'rate' and created_at > now() - interval '20 hours') then
      perform public.notify(r.user_id, null, 'rate', null, null, r.title); sent := sent + 1;
    end if;
  end loop;
  delete from public.app_errors where last_at < now() - interval '30 days';
  return sent;
end $$;
revoke all on function public.send_due_reminders() from public, anon, authenticated;
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('hadota-reminders', '*/5 * * * *', 'select public.send_due_reminders()');
exception when others then raise notice 'pg_cron is not available: reminders show in the app only'; end $$;

-- ===== the owner's page. Nobody is an owner until a row is added here by hand (Table Editor) =====
create table if not exists public.app_owners (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.app_owners enable row level security;
revoke all on public.app_owners from anon, authenticated;
create or replace function public.owner_report() returns jsonb
language plpgsql security definer stable set search_path = public as $$
begin
  if not exists (select 1 from public.app_owners where user_id = auth.uid()) then return null; end if;
  return jsonb_build_object(
    'errors', (select coalesce(jsonb_agg(to_jsonb(e) - 'id' order by e.last_at desc), '[]') from (select * from public.app_errors order by last_at desc limit 30) e),
    'votes', (select jsonb_build_object('up', count(*) filter (where vote = 1), 'down', count(*) filter (where vote = -1)) from public.answer_feedback where at > now() - interval '30 days'),
    'down', (select coalesce(jsonb_agg(jsonb_build_object('at', d.at, 'q', d.question, 'a', left(d.answer, 240), 'why', d.why, 'engine', d.engine) order by d.at desc), '[]') from (select * from public.answer_feedback where vote = -1 order by at desc limit 30) d),
    'ratings', (select jsonb_build_object('n', count(*), 'people', count(distinct user_id), 'avg', round(avg(reward)::numeric, 2)) from public.recipe_ratings),
    'chats', (select coalesce(sum(n), 0) from public.usage_quota where kind = 'chat' and day > current_date - 7),
    'people', (select count(*) from public.profiles));
end $$;
revoke all on function public.owner_report() from public, anon;
grant execute on function public.owner_report() to authenticated;

create or replace function public.delete_my_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from public.user_data       where user_id = auth.uid();
  delete from public.events          where user_id = auth.uid();
  delete from public.feedback        where user_id = auth.uid();
  delete from public.recipe_ratings  where user_id = auth.uid();
  delete from public.answer_feedback where user_id = auth.uid();
  delete from public.rate_reminders  where user_id = auth.uid();
end $$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
