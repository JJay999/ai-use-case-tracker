-- 0006_sample_data.sql
-- Sample use cases so the manager dashboard shows real numbers.
-- Run by hand in the Supabase SQL editor (as postgres), after 0001-0005.
-- The column guard trigger only applies to app requests (authenticated/anon),
-- so status and manager_comment can be set here.
--
-- Needs these users to exist (signed up through the app, so they have a profile):
--   employee1@test.com, employee2@test.com, manager@demo.com
-- Safe to run more than once: a row is skipped when a use case with the same title exists.

-- 1. Stop with a clear message if a user or their profile is missing
--    (otherwise their rows would be skipped without notice).
do $$
declare
  missing text;
begin
  select string_agg(e.email, ', ')
  into missing
  from (values ('employee1@test.com'), ('employee2@test.com'), ('manager@demo.com')) as e(email)
  where not exists (
    select 1
    from auth.users u
    join public.profiles p on p.id = u.id
    where lower(u.email) = e.email
  );

  if missing is not null then
    raise exception 'Sample data needs these users (with a profile) first: %', missing;
  end if;
end
$$;

-- 2. The sample use cases. Users and departments are looked up by email and name.
insert into public.use_cases
  (user_id, title, problem, ai_tool, department_id, hours_saved_per_week,
   status, manager_comment, created_at)
select
  p.id,
  v.title,
  v.problem,
  v.ai_tool,
  d.id,
  v.hours,
  v.status,
  v.manager_comment,
  now() - make_interval(days => v.days_ago)
from (
  values
    -- In use
    ('employee1@test.com', 'Sales', 'Drafting follow-up emails after client calls',
     'Writing a personal follow-up email after every sales call took 10-15 minutes each.',
     'ChatGPT', 4.0, 'In use',
     'Great time saver. Keep checking prices and dates before sending.', 60),
    ('employee1@test.com', 'Sales', 'Summarising CRM notes before account reviews',
     'Before quarterly account reviews I had to read months of scattered CRM notes per client.',
     'Claude', 3.0, 'In use',
     'Approved. Do not paste contract values into the prompt.', 52),
    ('employee2@test.com', 'Marketing', 'First drafts of social media posts',
     'Coming up with several post variants per campaign every week was slow and repetitive.',
     'ChatGPT', 3.5, 'In use',
     'Approved. Final wording still goes through brand review.', 48),
    ('employee2@test.com', 'Marketing', 'Turning webinar recordings into blog articles',
     'Webinar content was rarely reused because writing an article from a recording took most of a day.',
     'Claude', 5.0, 'In use',
     'Excellent reuse of content. Share the prompt with the team.', 41),
    ('employee1@test.com', 'Finance', 'Explaining budget variances in the monthly report',
     'Writing the commentary for every budget line that was over or under plan took hours each month.',
     'Copilot', 6.0, 'In use',
     'Works well inside Excel. Numbers must still be checked by the controller.', 39),
    ('employee2@test.com', 'HR', 'Writing job descriptions from hiring manager notes',
     'Hiring managers send rough bullet points and turning them into a full job ad took a long time.',
     'Gemini', 2.5, 'In use',
     'Approved. Check every ad for inclusive language before publishing.', 35),
    ('manager@demo.com', 'IT', 'Writing PowerShell scripts for routine admin tasks',
     'Small admin tasks like bulk user updates were done by hand because writing scripts took too long.',
     'Copilot', 8.0, 'In use',
     'Approved. Scripts must be tested on a test account first.', 30),
    ('employee1@test.com', 'IT', 'Answering common helpdesk questions',
     'The helpdesk answered the same password and VPN questions many times a week.',
     'Other', 7.0, 'In use',
     'Approved for the internal knowledge-base assistant only.', 26),
    ('employee2@test.com', 'Finance', 'Matching unclear bank transactions to invoices',
     'Transactions with vague references had to be matched to invoices manually at month end.',
     'Claude', 4.5, 'In use',
     'Approved. Keep a human check before booking.', 21),
    ('manager@demo.com', 'HR', 'Summarising employee survey comments',
     'Hundreds of open survey comments had to be read and grouped into themes by hand.',
     'ChatGPT', 3.0, 'In use',
     'Approved. Only use the anonymised export.', 18),

    -- Testing
    ('employee1@test.com', 'Sales', 'Preparing call briefs from public company news',
     'Researching a prospect before a first call took about 30 minutes.',
     'Gemini', 2.0, 'Testing',
     'Test for two weeks and compare the briefs with manual research.', 14),
    ('employee2@test.com', 'IT', 'Generating unit tests for legacy code',
     'Old internal tools have almost no tests, so every change is risky.',
     'Copilot', 5.0, 'Testing',
     'Promising. Report how many generated tests needed fixes.', 10),
    ('manager@demo.com', 'Marketing', 'Translating product pages into German and French',
     'External translation of every product page update took days and cost money.',
     'Other', 4.0, 'Testing',
     'Testing with DeepL. A native speaker must review before publishing.', 8),

    -- Idea (not reviewed yet, so no comment)
    ('employee1@test.com', 'HR', 'Drafting onboarding plans for new hires',
     'Every new hire needs a first-week plan and managers write each one from scratch.',
     'Claude', 2.0, 'Idea', null, 5),
    ('employee2@test.com', 'Sales', 'Cleaning up duplicate contacts in the CRM',
     'The CRM has many duplicate contacts with slightly different spellings.',
     'ChatGPT', 1.5, 'Idea', null, 3),

    -- Rejected
    ('employee2@test.com', 'Finance', 'Uploading payroll files for analysis',
     'Analysing salary trends across departments takes a lot of spreadsheet work.',
     'ChatGPT', 3.0, 'Rejected',
     'Rejected: payroll data must not be uploaded to external AI tools.', 33),
    ('employee1@test.com', 'Marketing', 'Generating images for the print catalogue',
     'Buying stock photos for every catalogue page is expensive.',
     'Gemini', 1.0, 'Rejected',
     'Rejected for now: unclear image rights for printed material.', 24)
) as v(email, department, title, problem, ai_tool, hours, status, manager_comment, days_ago)
join auth.users u on lower(u.email) = v.email
join public.profiles p on p.id = u.id
join public.departments d on d.name = v.department
where not exists (
  select 1 from public.use_cases uc where uc.title = v.title
);
