-- 0002_triggers.sql
-- Helper function + triggers. Run after 0001_schema.sql.
-- Safe to run more than once: functions use "create or replace",
-- triggers are dropped (if they exist) and created again.
--
-- How the "column guard" triggers know who is calling:
--   Requests from the app (supabase-js) run as the database role
--   'authenticated' (logged in) or 'anon' (not logged in).
--   The Supabase dashboard and SQL editor run as 'postgres'.
--   The guards only apply to 'authenticated' and 'anon', so you can still
--   set someone's role to 'manager' by hand in the dashboard.

------------------------------------------------------------------------
-- Helper: is the logged-in user a manager?
-- "security definer" lets it read profiles without going through RLS,
-- which avoids an endless loop when a profiles policy calls it.
------------------------------------------------------------------------
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public;
grant execute on function public.is_manager() to anon, authenticated;

------------------------------------------------------------------------
-- 1. New user -> profile
-- Copies full_name and department_id from the sign-up data
-- (supabase.auth.signUp({ ..., options: { data: { full_name, department_id } } })).
-- role is ALWAYS 'employee', whatever the sign-up data says.
-- An unknown or invalid department_id is saved as empty, so sign-up never fails on it.
------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dept_text text := trim(new.raw_user_meta_data ->> 'department_id');
  dept_id   uuid;
begin
  -- Only cast to uuid if the text really looks like a uuid,
  -- otherwise the cast would raise an error and block the sign-up.
  if dept_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select d.id into dept_id
    from public.departments d
    where d.id = dept_text::uuid;
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    dept_id,
    'employee'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

------------------------------------------------------------------------
-- 2. updated_at = now() on every change of a use case
------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists use_cases_set_updated_at on public.use_cases;
create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();

------------------------------------------------------------------------
-- 3. Profiles guard: users can never change a role from the app.
------------------------------------------------------------------------
create or replace function public.guard_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;  -- dashboard / SQL editor: allowed
  end if;

  if new.role is distinct from old.role then
    raise exception 'You cannot change a role from the app.'
      using errcode = '42501';
  end if;

  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists profiles_guard_columns on public.profiles;
create trigger profiles_guard_columns
  before update on public.profiles
  for each row execute function public.guard_profile_columns();

------------------------------------------------------------------------
-- 4. Use cases guard (RLS checks rows, this checks columns):
--   * Employee creates a use case: status is forced to 'Idea',
--     manager_comment to empty.
--   * Employee edits a use case: changing status or manager_comment is refused.
--   * Manager edits someone else's use case: only status and
--     manager_comment may change.
--   * Nobody can move a use case to another user or change created_at.
------------------------------------------------------------------------
create or replace function public.guard_use_case_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  manager boolean;
begin
  if current_user not in ('authenticated', 'anon') then
    return new;  -- dashboard / SQL editor: allowed
  end if;

  manager := public.is_manager();

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.updated_at := now();
    if not manager then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'A use case cannot be moved to another user.'
      using errcode = '42501';
  end if;
  new.created_at := old.created_at;

  if not manager then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only a manager can change status or manager_comment.'
        using errcode = '42501';
    end if;
  elsif old.user_id is distinct from auth.uid() then
    if (new.title, new.problem, new.ai_tool, new.department_id, new.hours_saved_per_week)
       is distinct from
       (old.title, old.problem, old.ai_tool, old.department_id, old.hours_saved_per_week) then
      raise exception 'Managers can only change status and manager_comment on other people''s use cases.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists use_cases_guard_columns on public.use_cases;
create trigger use_cases_guard_columns
  before insert or update on public.use_cases
  for each row execute function public.guard_use_case_columns();
