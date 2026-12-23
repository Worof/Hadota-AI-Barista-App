-- 012: guests choose their own coffee from a link, without an account. Everything goes through these functions, and is deleted after 3 days. Run once, after 011. Safe to re-run.
create table if not exists public.parties (
  code text primary key,
  host uuid not null unique references public.profiles(id) on delete cascade,
  at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.party_picks (
  code text not null references public.parties(code) on delete cascade,
  token uuid not null,
  name text not null check (char_length(name) between 1 and 30),
  drink text not null check (drink ~ '^[a-z0-9-]{2,30}$'),
  serve text not null check (serve in ('hot', 'iced')),
  sugar text not null check (sugar in ('none', 'light', 'medium', 'sweet')),
  decaf boolean not null default false,
  milk text not null default '' check (milk ~ '^[a-z]{0,20}$'),
  updated_at timestamptz not null default now(),
  primary key (code, token)
);
alter table public.parties enable row level security;
alter table public.party_picks enable row level security;
revoke all on public.parties, public.party_picks from anon, authenticated;

-- the host's link. Asking again gives the same one until it is ended or three days old
create or replace function public.party_start(at timestamptz default null) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  delete from public.parties p where p.host = auth.uid() and p.created_at < now() - interval '3 days';
  update public.parties p set at = coalesce(party_start.at, p.at) where p.host = auth.uid() returning p.code into c;
  if c is null then
    c := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    insert into public.parties (code, host, at) values (c, auth.uid(), party_start.at);
  end if;
  return c;
end $$;
create or replace function public.party_end() returns void language sql security definer set search_path = public as $$ delete from public.parties where host = auth.uid() $$;
create or replace function public.party_list() returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object('code', p.code, 'picks', (select coalesce(jsonb_agg(jsonb_build_object('token', k.token, 'name', k.name, 'drink', k.drink, 'serve', k.serve, 'sugar', k.sugar, 'decaf', k.decaf, 'milk', k.milk) order by k.updated_at), '[]') from public.party_picks k where k.code = p.code))
  from public.parties p where p.host = auth.uid() and p.created_at > now() - interval '3 days'
$$;
revoke all on function public.party_start(timestamptz), public.party_end(), public.party_list() from public, anon;
grant execute on function public.party_start(timestamptz), public.party_end(), public.party_list() to authenticated;

-- the guest's side: only somebody with the link gets anything, and only the host's name and the time
create or replace function public.party_info(code text) returns jsonb language sql security definer stable set search_path = public as $$
  select jsonb_build_object('host', f.name, 'at', p.at) from public.parties p join public.profiles f on f.id = p.host where p.code = party_info.code and p.created_at > now() - interval '3 days'
$$;
create or replace function public.party_pick(code text, token uuid, name text, drink text, serve text, sugar text, decaf boolean, milk text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.parties p where p.code = party_pick.code and p.created_at > now() - interval '3 days') then return false; end if;
  perform 1 from public.parties p where p.code = party_pick.code for update;   -- one at a time, so the limit holds
  if (select count(*) from public.party_picks k where k.code = party_pick.code and k.token <> party_pick.token) >= 30 then return false; end if;
  insert into public.party_picks as k (code, token, name, drink, serve, sugar, decaf, milk)
    values (party_pick.code, party_pick.token, left(btrim(regexp_replace(party_pick.name, '\s+', ' ', 'g')), 30), party_pick.drink, party_pick.serve, party_pick.sugar, coalesce(party_pick.decaf, false), coalesce(party_pick.milk, ''))
    on conflict on constraint party_picks_pkey do update set name = excluded.name, drink = excluded.drink, serve = excluded.serve, sugar = excluded.sugar, decaf = excluded.decaf, milk = excluded.milk, updated_at = now();
  return true;
end $$;
revoke all on function public.party_info(text), public.party_pick(text, uuid, text, text, text, text, boolean, text) from public;
grant execute on function public.party_info(text), public.party_pick(text, uuid, text, text, text, text, boolean, text) to anon, authenticated;

do $$ begin
  perform cron.schedule('hadota-parties', '17 * * * *', $c$delete from public.parties where created_at < now() - interval '3 days'$c$);
exception when others then raise notice 'pg_cron is not available: old links stop working anyway, their rows stay'; end $$;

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
  delete from public.parties         where host = auth.uid();
end $$;
revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated;
