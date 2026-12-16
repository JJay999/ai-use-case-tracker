-- 0001_schema.sql
-- The three tables of the app, with their checks.
-- Safe to run more than once: every table is created only if it does not exist yet.

-- Departments (Sales, Marketing, ...). Filled by 0004_seed_departments.sql.
create table if not exists public.departments (
  id   bigint generated always as identity primary key,
  name text not null unique check (length(trim(name)) > 0)
);

-- One profile per user. id = auth.users.id, created automatically on sign-up
-- (see handle_new_user in 0002_triggers.sql).
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text,
  department_id bigint references public.departments (id) on delete set null,
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

-- Use cases logged by employees and reviewed by managers.
create table if not exists public.use_cases (
  id                   bigint generated always as identity primary key,
  user_id              uuid not null default auth.uid()
                       references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text,
  ai_tool              text not null
                       check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        bigint references public.departments (id) on delete set null,
  hours_saved_per_week numeric(6, 1) not null default 0
                       check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- Indexes for the lookups the app and the RLS policies do most.
create index if not exists use_cases_user_id_idx       on public.use_cases (user_id);
create index if not exists use_cases_department_id_idx on public.use_cases (department_id);
create index if not exists profiles_department_id_idx  on public.profiles (department_id);
