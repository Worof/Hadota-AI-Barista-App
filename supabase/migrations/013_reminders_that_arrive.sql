-- 013: reminders that really arrive: on time while somebody is drinking, three mornings instead of one, guests' choices, news from the owner, and a list of what is coming. Run once, after 012. Safe to re-run.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('like','comment','reply','repost','join','joined','declined','table_post','update','rate','beans','today','guest'));

-- whoever brews at midnight is awake: a reminder within half an hour of brewing comes on time. Later ones still wait for the morning
create or replace function public.remind_rating(recipe text, title text, minutes int) returns void
language plpgsql security definer set search_path = public as $$
declare due timestamptz := now() + make_interval(mins => greatest(5, least(1440, remind_rating.minutes)));
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  insert into public.rate_reminders as r (user_id, recipe, title, due_at)
    values (auth.uid(), left(remind_rating.recipe, 40), left(remind_rating.title, 120), case when remind_rating.minutes <= 30 then due else public.polite_time(due) end)
    on conflict (user_id) do update set recipe = excluded.recipe, title = excluded.title, due_at = excluded.due_at;
end $$;
revoke all on function public.remind_rating(text, text, int) from public, anon;
grant execute on function public.remind_rating(text, text, int) to authenticated;

-- the coffee of the day comes for three mornings without a visit, then stops
alter table public.nudges add column if not exists more int not null default 0;
create or replace function public.plan_nudge(what text, body text, due timestamptz) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  if due < now() - interval '1 minute' or due > now() + interval '60 days' then raise exception 'bad-time'; end if;
  insert into public.nudges as n (user_id, what, body, due_at, more)
    values (auth.uid(), plan_nudge.what, left(plan_nudge.body, 160), case when plan_nudge.what = 'today' then due else public.polite_time(due) end, case when plan_nudge.what = 'today' then 2 else 0 end)
    on conflict on constraint nudges_pkey do update set body = excluded.body, due_at = excluded.due_at, more = excluded.more;
end $$;
revoke all on function public.plan_nudge(text, text, timestamptz) from public, anon;
grant execute on function public.plan_nudge(text, text, timestamptz) to authenticated;
create or replace function public.send_due_nudges() returns int
language plpgsql security definer set search_path = public as $$
declare r record; sent int := 0;
begin
  for r in delete from public.nudges where due_at <= now() returning user_id, what, body, due_at, more loop
    perform public.notify(r.user_id, null, case when r.what = 'today' then 'today' else 'beans' end, null, null, r.body); sent := sent + 1;
    if r.more > 0 then
      insert into public.nudges (user_id, what, body, due_at, more) values (r.user_id, r.what, 'حدوتة مختارلك قهوة النهارده. تعالى شوفها', r.due_at + interval '1 day', r.more - 1) on conflict on constraint nudges_pkey do nothing;
    end if;
  end loop;
  return sent;
end $$;
revoke all on function public.send_due_nudges() from public, anon, authenticated;

-- what is coming, so nobody has to guess
create or replace function public.my_reminders() returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('what', x.what, 'body', x.body, 'at', x.at) order by x.at), '[]') from (
    select 'rate' as what, title as body, due_at as at from public.rate_reminders where user_id = auth.uid()
    union all select what, body, due_at from public.nudges where user_id = auth.uid()) x
$$;
revoke all on function public.my_reminders() from public, anon;
grant execute on function public.my_reminders() to authenticated;

-- news to everybody, from the owner's page. Ten minutes apart, so a second tap does nothing
create or replace function public.owner_announce(txt text) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_owner() then raise exception 'not-owner'; end if;
  if exists (select 1 from public.app_updates where created_at > now() - interval '10 minutes') then raise exception 'rate limit'; end if;
  insert into public.app_updates (body) values (left(btrim(owner_announce.txt), 200));
  select count(distinct user_id) into n from public.push_subscriptions;
  return n;
end $$;
revoke all on function public.owner_announce(text) from public, anon;
grant execute on function public.owner_announce(text) to authenticated;

-- a guest chose: the host hears about it, once for each guest
create or replace function public.notify_pick() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.notify((select host from public.parties where code = new.code), null, 'guest', null, null, new.name);
  return null;
end $$;
revoke all on function public.notify_pick() from public, anon, authenticated;
drop trigger if exists notify_pick on public.party_picks;
create trigger notify_pick after insert on public.party_picks for each row execute function public.notify_pick();
