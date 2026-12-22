-- 007: "send me a trial notification". Goes only to the caller, at most 5 a day, through the same path as real ones.
-- Run once, after 006. Safe to re-run.
create or replace function public.test_push() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not-signed-in'; end if;
  if not exists (select 1 from public.push_subscriptions where user_id = auth.uid()) or not public.use_quota('push_test', 5) then return false; end if;
  insert into public.notifications (user_id, kind, body) values (auth.uid(), 'update', 'الإشعارات شغالة. هنقولك لما حد يعلّق على منشورك أو يعجبه.');
  return true;
end $$;
revoke all on function public.test_push() from public, anon;
grant execute on function public.test_push() to authenticated;
