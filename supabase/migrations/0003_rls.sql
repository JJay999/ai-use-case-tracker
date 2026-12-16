-- 0003_rls.sql
-- Row Level Security: who may see or change which rows.
-- Run after 0002_triggers.sql (the policies use public.is_manager()).
-- Safe to run more than once: each policy is dropped (if it exists) and created again.
--
-- Column rules (status, manager_comment, role) are enforced by the
-- triggers in 0002_triggers.sql, because RLS works per row, not per column.

------------------------------------------------------------------------
-- Table privileges for the app roles. RLS then narrows these down per row.
------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

revoke all on public.departments from anon, authenticated;
revoke all on public.profiles    from anon, authenticated;
revoke all on public.use_cases   from anon, authenticated;

grant select                         on public.departments to anon, authenticated;
grant select, update                 on public.profiles    to authenticated;
grant select, insert, update, delete on public.use_cases   to authenticated;

------------------------------------------------------------------------
-- Turn RLS on
------------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

------------------------------------------------------------------------
-- departments: everyone may read (also before login, for the sign-up
-- dropdown). Nobody may change them from the app.
------------------------------------------------------------------------
drop policy if exists "departments: anyone can read" on public.departments;
create policy "departments: anyone can read"
  on public.departments
  for select
  to anon, authenticated
  using (true);

------------------------------------------------------------------------
-- profiles: read your own, managers read all; update only your own.
-- No insert (the sign-up trigger does it) and no delete from the app.
------------------------------------------------------------------------
drop policy if exists "profiles: read own or manager reads all" on public.profiles;
create policy "profiles: read own or manager reads all"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

------------------------------------------------------------------------
-- use_cases
------------------------------------------------------------------------
drop policy if exists "use_cases: read own or manager reads all" on public.use_cases;
create policy "use_cases: read own or manager reads all"
  on public.use_cases
  for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

drop policy if exists "use_cases: create own" on public.use_cases;
create policy "use_cases: create own"
  on public.use_cases
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "use_cases: update own" on public.use_cases;
create policy "use_cases: update own"
  on public.use_cases
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Managers may update any row; the trigger limits them to status and
-- manager_comment on other people's rows.
drop policy if exists "use_cases: manager updates all" on public.use_cases;
create policy "use_cases: manager updates all"
  on public.use_cases
  for update
  to authenticated
  using ((select public.is_manager()))
  with check ((select public.is_manager()));

drop policy if exists "use_cases: delete own" on public.use_cases;
create policy "use_cases: delete own"
  on public.use_cases
  for delete
  to authenticated
  using (user_id = (select auth.uid()));
