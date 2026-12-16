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
├── public/
│   └── _redirects           # Netlify SPA fallback: /*  /index.html  200
├── src/
│   ├── lib/
│   │   └── supabaseClient.js # the single Supabase client (reads VITE_ env vars)
│   ├── App.jsx               # routes
│   ├── main.jsx              # entry point (BrowserRouter)
│   └── index.css             # Tailwind import
├── supabase/
│   └── migrations/           # all SQL: numbered .sql files (schema, triggers, RLS)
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
```

## Database tables (keep these exact names)

- **departments**(id, name)
- **profiles**(id, full_name, department_id, role default `'employee'`, created_at)
  - `id` = the user's `auth.users.id`
- **use_cases**(id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status default `'Idea'`, manager_comment, created_at, updated_at)

## Roles

- `employee` (default) and `manager`.
- The manager role is **only** set by hand in the Supabase dashboard. The app never offers a way to change roles.

## Rules (must follow)

- **Security lives in the database.** Every table has RLS enabled with policies, and triggers enforce the column rules. Frontend checks are for UX only, never the only protection.
- **Employees can never change `status` or `manager_comment`.** Enforce this with a trigger and RLS, not just by hiding fields in the UI.
- **Users can never change their own `role`.**
- **Only the anon/publishable key goes in the frontend.** Never use, request, or write the `service_role` key anywhere: not in code, `.env`, docs, or SQL.
- **All SQL goes in `supabase/migrations/`** as numbered files (e.g. `001_schema.sql`, `002_rls.sql`, `003_triggers.sql`). Never change the database only through the dashboard SQL editor without saving the SQL here.
- **Never commit `.env`.** It is in `.gitignore`. Only `.env.example` (no values) is committed.
- **One branch per feature** (`feature/<name>`), merged into `main` only through a GitHub pull request. `main` must always be deployable (`npm run build` passes).
- **Commit often** with clear, descriptive messages.
- **Keep this file current.** Update CLAUDE.md whenever the structure, tables, commands, or rules change.
