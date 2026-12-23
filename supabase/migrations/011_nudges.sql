-- 011: reminders the app plans ahead: beans at their best, beans running out, the coffee of the day. Run once, after 010. Safe to re-run.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('like','comment','reply','repost','join','joined','declined','table_post','update','rate','beans','today'));

-- one planned reminder of each sort for a person. The app writes the next one on each visit, so somebody who stops opening the app stops being reminded
create table if not exists public.nudges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  what text not null check (what in ('peak', 'low', 'today')),
  body text not null check (char_length(body) <= 160),
  due_at timestamptz not null,
  primary key (user_id, what)
);
alter table public.nudges enable row level security;
revoke all on public.nudges from anon, authenticated;

create or replace function public.plan_nudge(what text, body text, due timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  if due < now() - interval '1 minute' or due > now() + interval '60 days' then raise exception 'bad-time'; end if;
  -- the morning coffee comes at the hour the person chose; the others never wake anybody up
  insert into public.nudges as n (user_id, what, body, due_at)
    values (auth.uid(), plan_nudge.what, left(plan_nudge.body, 160), case when plan_nudge.what = 'today' then due else public.polite_time(due) end)
    on conflict on constraint nudges_pkey do update set body = excluded.body, due_at = excluded.due_at;
end $$;
create or replace function public.cancel_nudge(what text) returns void language sql security definer set search_path = public as $$
  delete from public.nudges n where n.user_id = auth.uid() and n.what = cancel_nudge.what
$$;
revoke all on function public.plan_nudge(text, text, timestamptz), public.cancel_nudge(text) from public, anon;
grant execute on function public.plan_nudge(text, text, timestamptz), public.cancel_nudge(text) to authenticated;

create or replace function public.send_due_nudges() returns int
language plpgsql security definer set search_path = public as $$
declare r record; sent int := 0;
begin
  for r in delete from public.nudges where due_at <= now() returning user_id, what, body loop
    perform public.notify(r.user_id, null, case when r.what = 'today' then 'today' else 'beans' end, null, null, r.body); sent := sent + 1;
  end loop;
  return sent;
end $$;
revoke all on function public.send_due_nudges() from public, anon, authenticated;
do $$ begin
  perform cron.schedule('hadota-nudges', '*/5 * * * *', 'select public.send_due_nudges()');
exception when others then raise notice 'pg_cron is not available: these reminders show in the app only'; end $$;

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
  delete from public.nudges          where user_id = auth.uid();
end $$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
