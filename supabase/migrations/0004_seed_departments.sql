-- 0004_seed_departments.sql
-- The starting list of departments.
-- Safe to run more than once: existing names are skipped.

insert into public.departments (name)
values
  ('Sales'),
  ('Marketing'),
  ('Finance'),
  ('HR'),
  ('IT')
on conflict (name) do nothing;
