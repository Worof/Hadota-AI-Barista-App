-- 014: a push that was cut off is sent again, and every device says what it really showed. Run once, after 013. Safe to re-run.
-- Why: the database waited 5 seconds for send-push. When the function was slow to wake up, the call was dropped, the notification stayed inside the app, and nobody tried again.
alter table public.notifications add column if not exists push_due timestamptz;             -- when to try again; empty = nothing left to send
alter table public.notifications add column if not exists push_tries int not null default 0;
alter table public.notifications add column if not exists push_ok text[] not null default '{}';  -- fingerprints of the devices that have it already
create index if not exists notifications_to_push on public.notifications (push_due) where push_due is not null;
alter table public.push_subscriptions add column if not exists sent_at timestamptz;          -- the push service took it
alter table public.push_subscriptions add column if not exists shown_at timestamptz;         -- the device put it on the screen
alter table public.push_subscriptions add column if not exists fail text;                    -- why the push service refused it the last time

create or replace function public.call_push(what jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare url text; key text;
begin
  select value into url from public.app_secrets where name = 'functions_url';
  if url is null then return false; end if;
  select value into key from public.app_secrets where name = 'hook_secret';
  perform net.http_post(url := url || '/send-push', body := what, headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', key), timeout_milliseconds := 45000);
  return true;
end $$;
revoke all on function public.call_push(jsonb) from public, anon, authenticated;

create or replace function public.push_notification() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.push_subscriptions where user_id = new.user_id) then return null; end if;
  if public.call_push(jsonb_build_object('id', new.id)) and exists (select 1 from public.app_secrets where name = 'push_confirms') then update public.notifications set push_due = now() + interval '1 minute' where id = new.id; end if;
  return null;
exception when others then return null;   -- a push problem must never block a like or a comment
end $$;

-- 'push_confirms' is written by the version of send-push that reports back. Without it nothing is repeated, or an older version would send the same thing five times
-- every minute: what send-push has not confirmed is sent again, five times at most, and not when it has been read or is three hours old
create or replace function public.push_again() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  update public.notifications set push_due = null where push_due <= now() and (read_at is not null or push_tries >= 5 or created_at < now() - interval '3 hours');
  for r in update public.notifications set push_tries = push_tries + 1, push_due = now() + make_interval(mins => 2 * (push_tries + 1))
           where id in (select id from public.notifications where push_due <= now() order by push_due limit 50 for update skip locked) returning id loop
    perform public.call_push(jsonb_build_object('id', r.id)); n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.push_again() from public, anon, authenticated;
do $$ begin
  perform cron.schedule('hadota-push-again', '* * * * *', 'select public.push_again()');
exception when others then raise notice 'pg_cron is not there: pushes are not repeated'; end $$;

-- opening the app registers the device again. What is known about it stays, unless the phone moved to another person
create or replace function public.save_push(endpoint text, p256dh text, auth_key text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from public.push_subscriptions s where s.endpoint = save_push.endpoint and s.user_id <> auth.uid();
  insert into public.push_subscriptions as s (endpoint, user_id, p256dh, auth) values (save_push.endpoint, auth.uid(), save_push.p256dh, save_push.auth_key)
    on conflict on constraint push_subscriptions_pkey do update set p256dh = excluded.p256dh, auth = excluded.auth;
end $$;
revoke all on function public.save_push(text, text, text) from public, anon;
grant execute on function public.save_push(text, text, text) to authenticated;

-- a trial for one device, a few seconds later, so there is time to close the app. It leaves nothing in the list of notifications
drop function if exists public.test_push();
create or replace function public.test_push(device text default null, wait int default 0) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  if not exists (select 1 from public.push_subscriptions s where s.user_id = auth.uid() and (device is null or s.endpoint = device)) or not public.use_quota('push_test', 10) then return false; end if;
  return public.call_push(jsonb_build_object('test', auth.uid(), 'device', device, 'wait', greatest(0, least(20, coalesce(wait, 0)))));
end $$;
revoke all on function public.test_push(text, int) from public, anon;
grant execute on function public.test_push(text, int) to authenticated;
