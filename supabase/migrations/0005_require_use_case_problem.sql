-- 0005_require_use_case_problem.sql
-- Makes use_cases.problem required in the database, not only in the form:
-- it can no longer be empty (NULL) or only spaces.
-- Run after 0004_seed_departments.sql. Safe to run more than once.

-- 1. Existing rows without a problem would block the new rule,
--    so give them a placeholder text first. (Rows that already have one are not touched.)
update public.use_cases
set problem = '(No description yet)'
where problem is null
   or length(trim(problem)) = 0;

-- 2. Not empty (NULL).
alter table public.use_cases
  alter column problem set not null;

-- 3. Not only spaces.
alter table public.use_cases
  drop constraint if exists use_cases_problem_not_blank;

alter table public.use_cases
  add constraint use_cases_problem_not_blank
  check (length(trim(problem)) > 0);
