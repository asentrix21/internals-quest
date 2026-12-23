-- Internals Quest: per-user progress, one row per (user, level).
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create table if not exists public.progress (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  level_id   text        not null check (char_length(level_id) between 1 and 64),
  stars      smallint    not null default 0 check (stars between 0 and 3),
  mission    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, level_id)
);

-- Row-level security: every signed-in user can only see and change their own rows.
-- The browser uses the public (publishable/anon) key, so these policies ARE the access control.
alter table public.progress enable row level security;

drop policy if exists "read own progress" on public.progress;
create policy "read own progress" on public.progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "insert own progress" on public.progress;
create policy "insert own progress" on public.progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "update own progress" on public.progress;
create policy "update own progress" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "delete own progress" on public.progress;
create policy "delete own progress" on public.progress
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Upsert that never loses progress: stars only go up, a finished mission stays finished.
-- That way a stale phone can't overwrite better progress from the laptop.
-- security invoker = runs as the calling user, so the RLS policies above still apply.
create or replace function public.save_progress(items jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.progress (user_id, level_id, stars, mission)
  select
    auth.uid(),
    item ->> 'level_id',
    least(greatest(coalesce((item ->> 'stars')::int, 0), 0), 3),
    coalesce((item ->> 'mission')::boolean, false)
  from jsonb_array_elements(items) as item
  where auth.uid() is not null
    and jsonb_array_length(items) <= 200
  on conflict (user_id, level_id) do update
    set stars      = greatest(public.progress.stars, excluded.stars),
        mission    = public.progress.mission or excluded.mission,
        updated_at = now();
$$;

revoke execute on function public.save_progress(jsonb) from public, anon;
grant execute on function public.save_progress(jsonb) to authenticated;
