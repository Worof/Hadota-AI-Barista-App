-- Answers to general coffee questions ("what is the difference between..."), reused for 30 days so the free model allowance lasts longer.
-- id is a fingerprint; the question and the person are not stored. Only the ask-hadota function (service role) can read or write it.
create table if not exists public.chat_answers (id text primary key check (length(id) = 64), reply jsonb not null, created_at timestamptz not null default now());
alter table public.chat_answers enable row level security;
revoke all on public.chat_answers from anon, authenticated;
grant select, insert, update, delete on public.chat_answers to service_role;
