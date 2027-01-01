-- تقدم كل يوم في صف واحد، وكل مستخدم يشوف صفوفه هو بس
create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day text not null check (day ~ '^2027-[0-9]{2}-[0-9]{2}$'),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 60000),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.progress enable row level security;
revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;
drop policy if exists "own rows" on public.progress;
create policy "own rows" on public.progress for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
