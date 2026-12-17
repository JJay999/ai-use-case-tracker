# AI Use-Case Tracker

Employees log how they use AI at work. A manager reviews each use case (status + comment) and sees a dashboard of hours saved per week.

## Stack

- **Frontend:** Vite + React, Tailwind CSS (v4, via `@tailwindcss/vite`), react-router-dom
- **Backend:** Supabase (Postgres + Auth), accessed only through `@supabase/supabase-js`
- **Hosting:** Netlify (static build from `dist/`; `public/_redirects` makes SPA routes work)
- All services run on free tiers.

## Folder structure

```
.
├── .claude/
│   └── skills/
│       └── new-dashboard-card/
│           └── SKILL.md      # how to add one card to the manager dashboard
├── public/
│   └── _redirects           # Netlify SPA fallback: /*  /index.html  200
├── src/
│   ├── components/
│   │   ├── Layout.jsx         # top nav (user name + Log out) and footer (GitHub link) on every page
│   │   ├── ProtectedRoute.jsx # ProtectedRoute (-> /login), ManagerRoute (-> /use-cases), GuestOnlyRoute (-> /use-cases)
│   │   ├── ReviewItem.jsx     # one row on /review; expands to change status + manager_comment
│   │   ├── FormUi.jsx         # shared form pieces (card, field, error/success boxes)
│   │   ├── UseCaseForm.jsx    # new/edit form + validation (sends only the 5 editable fields)
│   │   ├── StatusBadge.jsx    # coloured badge for Idea / Testing / In use / Rejected
│   │   └── StatCard.jsx       # one dashboard card (label, value or small table, hint, loading/error)
│   ├── context/
│   │   └── AuthContext.jsx    # session + profile; useAuth() gives user, profile, profileLoading, isManager
│   ├── hooks/
│   │   ├── useDepartments.js  # loads the departments list
│   │   └── useOwnUseCase.js   # loads one of the logged-in user's own use cases
│   ├── lib/
│   │   ├── supabaseClient.js # the single Supabase client (reads VITE_ env vars)
│   │   ├── authErrors.js     # Supabase auth errors -> clear messages
│   │   └── useCaseOptions.js # AI_TOOLS, STATUSES (match the DB checks), formatting helpers
│   ├── pages/
│   │   ├── Login.jsx         # /login (+ "Demo manager account" box)
│   │   ├── SignUp.jsx        # /signup (department dropdown from departments table)
│   │   ├── MyUseCases.jsx    # /use-cases: list of the user's own use cases
│   │   ├── NewUseCase.jsx    # /use-cases/new
│   │   ├── UseCaseDetail.jsx # /use-cases/:id: details, read-only status + comment, Edit, Delete
│   │   ├── EditUseCase.jsx   # /use-cases/:id/edit
│   │   ├── Review.jsx        # /review (managers): all use cases, status + department filters
│   │   └── Dashboard.jsx     # /dashboard (managers): company-wide cards, one shared use_cases load
│   ├── App.jsx               # routes
│   ├── main.jsx              # entry point (BrowserRouter)
│   └── index.css             # Tailwind import
├── supabase/
│   └── migrations/           # all SQL, run in number order
│       ├── 0001_schema.sql            # tables + checks
│       ├── 0002_triggers.sql          # is_manager(), sign-up, updated_at, column guards
│       ├── 0003_rls.sql               # grants + RLS policies
│       ├── 0004_seed_departments.sql  # Sales, Marketing, Finance, HR, IT
│       └── 0005_require_use_case_problem.sql  # use_cases.problem required (not null, not blank)
├── scripts/
│   └── seed-sample-data.mjs  # npm run seed: 17 sample use cases via supabase-js + anon key
├── .env.example              # template for .env (no values)
├── index.html
├── vite.config.js
└── package.json
```

## Run locally

```bash
npm install          # install dependencies
cp .env.example .env # then fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev          # dev server at http://localhost:5173
npm run build        # production build into dist/
npm run seed         # optional: add the 17 sample use cases (see "Sample data")
```

## Sample data

Sample data is not part of the schema, so it is not a migration. `scripts/seed-sample-data.mjs` adds 17 realistic use cases through the API, exactly like the app: it reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `.env` and logs in with supabase-js, so RLS and the guard triggers apply. It never uses the `service_role` key.

- **Re-run:** `npm run seed` (or `node scripts/seed-sample-data.mjs`). Safe to run again: titles that already exist (any user) are skipped, and existing rows are never changed.
- **Needs** these users, signed up through the app: `employee1@test.com` / `test1234`, `employee2@test.com` / `test1234`, `manager@demo.com` / `Manager123!` (role `manager`). Other passwords can be passed with `SEED_EMPLOYEE1_PASSWORD`, `SEED_EMPLOYEE2_PASSWORD`, `SEED_MANAGER_PASSWORD`.
- **Steps:** as the manager it reads existing titles; as each user it inserts their missing use cases (the guard trigger saves them as 'Idea' without a comment); then as the manager it sets `status` + `manager_comment` on the rows inserted in that run.
- **What the 17 rows add to the dashboard:** 46.5 h/week in use; statuses Idea 2 / Testing 3 / In use 10 / Rejected 2; In-use hours by department IT 15, Finance 10.5, Marketing 8.5, Sales 7, HR 5.5; tools ChatGPT 5, Claude 4, Copilot 3, Gemini 3, Other 2. All 5 departments, AI tools and statuses are used.

## Claude Code skills

- **`new-dashboard-card`** (`.claude/skills/new-dashboard-card/SKILL.md`): adds ONE number/card to the manager dashboard (`src/pages/Dashboard.jsx` + `src/components/StatCard.jsx`, created on first use). Use it with `/new-dashboard-card <what the card should show>`. Key rule: hours-saved totals count only use cases with status `'In use'`.

## Dashboard cards

`/dashboard` loads `use_cases` once (read-only) and each card is computed from those rows in `Dashboard.jsx`.

- **Hours saved per week:** sum of `hours_saved_per_week` over use cases with status `'In use'` only.
- **Use cases per status:** count of all use cases for each of Idea, Testing, In use, Rejected (zeros shown), plus the total.
- **Hours saved per week by department:** table of `hours_saved_per_week` summed per department over `'In use'` use cases only; every department is listed (0 if none), "No department" is added when such use cases save hours; highest first.
- **Most used AI tools:** count of use cases (all statuses) per `ai_tool`, every tool listed, sorted highest first.

## Routes

- `/login`, `/signup`: only when logged out (logged in -> `/use-cases`).
- `/use-cases`, `/use-cases/new`, `/use-cases/:id`, `/use-cases/:id/edit`: behind login (logged out -> `/login`). New protected pages go inside `<ProtectedRoute />` in `App.jsx`.
- The employee pages always filter on `user_id = <logged-in user>`. Managers can read everyone's rows through RLS, but "My use cases" shows only their own.
- Employee forms send only `title`, `problem`, `ai_tool`, `department_id`, `hours_saved_per_week` (plus `user_id` on insert). They never send `status` or `manager_comment`.
- `/review`: managers only (`<ManagerRoute />` inside `<ProtectedRoute />`; others -> `/use-cases`). The "Review" nav link shows only when `profile.role = 'manager'`. Filters are kept in the URL (`?status=…&department=<uuid>`). Saving a review sends only `status` and `manager_comment`. Hiding the page is UX only: RLS and the guard trigger are the real protection.
- `/dashboard`: managers only (same `<ManagerRoute />` block as `/review`). The "Dashboard" nav link sits next to "Review" and shows only for managers. Read-only: it never writes to the database.
- **Demo manager account** (shown on the login page): `manager@demo.com` / `Manager123!`. It is a normal Supabase user whose `role` was set to `manager` by hand in the dashboard.
- `/` and unknown paths -> `/use-cases`.

## Database tables (keep these exact names)

All ids and foreign keys are `uuid`. Table ids default to `gen_random_uuid()`.

- **departments**(id, name)
- **profiles**(id, full_name, department_id, role default `'employee'`, created_at)
  - `id` = the user's `auth.users.id`
- **use_cases**(id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status default `'Idea'`, manager_comment, created_at, updated_at)
  - `user_id` → `profiles.id`; `department_id` → `departments.id` (both tables)
  - `ai_tool` ∈ ChatGPT, Claude, Copilot, Gemini, Other
  - `status` ∈ Idea, Testing, In use, Rejected
  - `hours_saved_per_week` >= 0
  - `title` and `problem` are required (not null, not blank)

## Database security (how the rules are enforced)

- **Apply migrations** by running the files in `supabase/migrations/` in number order in the Supabase SQL editor. Each file is safe to run again.
- **Sign-up:** trigger `on_auth_user_created` (on `auth.users`) creates the profile from the sign-up data `full_name` and `department_id` (a department uuid as text; a missing or unknown one is saved as empty); `role` is always `'employee'`. The frontend passes these in `supabase.auth.signUp({ email, password, options: { data: { full_name, department_id } } })`.
- **`public.is_manager()`:** helper used by policies and triggers.
- **RLS:**
  - departments: anyone (also not logged in, for the sign-up dropdown) can read; nobody can change from the app.
  - profiles: read own, managers read all; update own; no insert/delete from the app.
  - use_cases: employees read/create/update/delete only their own; managers read all and update all.
- **Column guard triggers** (RLS is per row, these are per column). They apply only to app requests (roles `authenticated`/`anon`), not to the dashboard:
  - `guard_profile_columns`: `role` cannot be changed from the app.
  - `guard_use_case_columns`: a non-manager's new use case gets status `'Idea'` and no comment; non-managers cannot change `status`/`manager_comment`; managers can only change `status`/`manager_comment` on other people's use cases; `user_id` can never change.
- **`set_updated_at`:** sets `use_cases.updated_at` on every update.

## Roles

- `employee` (default) and `manager`.
- The manager role is **only** set by hand in the Supabase dashboard. The app never offers a way to change roles.

## Rules (must follow)

- **Security lives in the database.** Every table has RLS enabled with policies, and triggers enforce the column rules. Frontend checks are for UX only, never the only protection.
- **Employees can never change `status` or `manager_comment`.** Enforce this with a trigger and RLS, not just by hiding fields in the UI.
- **Users can never change their own `role`.**
- **Only the anon/publishable key goes in the frontend.** Never use, request, or write the `service_role` key anywhere: not in code, `.env`, docs, or SQL.
- **All SQL goes in `supabase/migrations/`** as numbered files (`0001_...sql`, `0002_...sql`, ...); a change to an existing database goes in a new file with the next number. Never change the database only through the dashboard SQL editor without saving the SQL here.
- **Never commit `.env`.** It is in `.gitignore`. Only `.env.example` (no values) is committed.
- **One branch per feature** (`feature/<name>`), merged into `main` only through a GitHub pull request. `main` must always be deployable (`npm run build` passes).
- **Commit often** with clear, descriptive messages.
- **Keep this file current.** Update CLAUDE.md whenever the structure, tables, commands, or rules change.
