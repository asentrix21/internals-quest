-- Internals Quest: practice state (review schedule, solved problems, drill scores, streak).
-- One JSON document per user. Run after 001_progress.sql, the same way: SQL Editor → New query → paste → Run.

create table if not exists public.practice_state (
  user_id    uuid        primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 1000000),
  version    bigint      not null default 1,
  updated_at timestamptz not null default now()
);

-- Same rule as progress: a signed-in user can only see and change their own row.
alter table public.practice_state enable row level security;

drop policy if exists "read own practice" on public.practice_state;
create policy "read own practice" on public.practice_state
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "insert own practice" on public.practice_state;
create policy "insert own practice" on public.practice_state
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "update own practice" on public.practice_state;
create policy "update own practice" on public.practice_state
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "delete own practice" on public.practice_state;
create policy "delete own practice" on public.practice_state
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Save only if nobody else saved since we read (optimistic concurrency).
-- expected_version = 0 means "I saw no row". Returns the new version, or null if the
-- row changed in the meantime; the app then re-reads, merges and tries again.
-- security invoker = runs as the caller, so the policies above still apply.
create or replace function public.save_practice(new_data jsonb, expected_version bigint)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v bigint;
begin
  if (select auth.uid()) is null then
    return null;
  end if;
  if expected_version = 0 then
    insert into public.practice_state (user_id, data)
    values ((select auth.uid()), new_data)
    on conflict (user_id) do nothing
    returning version into v;
  else
    update public.practice_state
       set data = new_data, version = version + 1, updated_at = now()
     where user_id = (select auth.uid()) and version = expected_version
    returning version into v;
  end if;
  return v;
end;
$$;

revoke execute on function public.save_practice(jsonb, bigint) from public, anon;
grant execute on function public.save_practice(jsonb, bigint) to authenticated;
