---
name: new-dashboard-card
description: Add ONE new number/card (a KPI tile such as "Total hours saved per week" or "Use cases in Testing") to the manager dashboard of the AI Use-Case Tracker, following this project's conventions. Use when the user asks to add a card, stat, number, metric or KPI to the dashboard. Creates src/pages/Dashboard.jsx and src/components/StatCard.jsx first if they do not exist yet.
---

# Add one card to the manager dashboard

Add exactly **one** card per use of this skill: the one the user asked for. If the request is unclear
(what to count, which statuses, which period), ask one short question before writing code.

Read `CLAUDE.md` first. Its rules always win over this file.

## 0. Before you start

- Work on a feature branch (`feature/dashboard` or `feature/<name>`), never on `main`.
  Check with `git branch --show-current`.
- Do not change the database for a card. If a card really needs a schema or RLS change, stop and tell the
  user. Any SQL goes in a **new** numbered file in `supabase/migrations/`.

## 1. Files and where things live

| What | Where |
|---|---|
| Dashboard page | `src/pages/Dashboard.jsx`, route `/dashboard` |
| Reusable card | `src/components/StatCard.jsx` |
| Supabase client | `src/lib/supabaseClient.js` (`import { supabase } from '../lib/supabaseClient'`) |
| Status / AI tool values | `src/lib/useCaseOptions.js` (`STATUSES`, `AI_TOOLS`, `formatHours`) |
| Error box | `ErrorMessage` from `src/components/FormUi.jsx` |
| Manager-only routes | `<ManagerRoute />` in `src/App.jsx` |
| Nav links | `src/components/Layout.jsx` (manager links only when `isManager`) |

### First use only: create the page and the card component

If `src/pages/Dashboard.jsx` does not exist yet:

1. Create `src/components/StatCard.jsx` (see section 4).
2. Create `src/pages/Dashboard.jsx` (see section 3).
3. In `src/App.jsx`, add `<Route path="/dashboard" element={<Dashboard />} />` **inside** the existing
   `<ManagerRoute />` block, next to `/review`.
4. In `src/components/Layout.jsx`, add a "Dashboard" link inside the existing `{isManager && (...)}`,
   styled like the "Review" link.

If they already exist, only add the new card. Do not restyle or rewrite the existing cards.

## 2. Querying Supabase (read-only)

- Use only the existing `supabase` client. It holds the **anon/publishable key**. Never use, ask for or
  write a `service_role` key.
- Dashboard queries are **read-only**: `select` only, never `insert` / `update` / `delete`.
- **RLS decides access.** A manager can read all `use_cases` and `profiles`, and everyone can read
  `departments`. Do not add `user_id` filters to "work around" RLS, and do not try to bypass it.
  The `/dashboard` route being manager-only is UX, not security.
- PostgREST aggregate functions (`sum()`, `count()` in `select`) are **off** by default in Supabase.
  Fetch the few columns you need and calculate in JavaScript.
- Counting rows only: `select('id', { count: 'exact', head: true })` returns `count` without rows.
- Joined names use the foreign-key hint, like `src/pages/Review.jsx` does:
  `department:departments!use_cases_department_id_fkey(name)`,
  `author:profiles!use_cases_user_id_fkey(full_name)`.
- Load data in `useEffect` with a `cancelled` flag and `console.error` the real error, the same pattern as
  `src/pages/MyUseCases.jsx`.

### One shared load, cards compute from it

`Dashboard.jsx` loads the use cases **once** and passes the rows to small calculation functions. A new card
usually means:

1. If needed, add the column(s) it uses to the shared `select(...)`.
2. Add a pure function `rows => value` at the top of `Dashboard.jsx` (or in `src/lib/dashboardStats.js`
   once there are more than ~4 of them).
3. Render one more `<StatCard />`.

Make a separate query only if the card needs data the shared load does not have, for example a count from
`profiles`.

## 3. Business rules

- **Hours saved only count use cases with status `'In use'`.** Ideas, tests and rejected use cases save
  nothing yet. Always filter on `status === 'In use'` before summing `hours_saved_per_week`, also in
  per-department or per-tool breakdowns. Put that rule in a code comment and in the card's `hint`.
- `hours_saved_per_week` comes back from Postgres `numeric` as a **string** or number. Always wrap it in
  `Number(...)` before adding.
- Counts of use cases (per status, per tool, total) include all statuses unless the card says otherwise.
- Use the values from `STATUSES` / `AI_TOOLS`. Never retype them as strings in a different spelling.
- Show hours with `formatHours(...)` (gives "12.5 h/week"). Show counts with `.toLocaleString()`.

Starting point for a new `src/pages/Dashboard.jsx`:

```jsx
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StatCard from '../components/StatCard'
import { ErrorMessage } from '../components/FormUi'
import { formatHours } from '../lib/useCaseOptions'

// Hours saved only count use cases that are actually 'In use'.
function totalHoursInUse(rows) {
  return rows
    .filter((uc) => uc.status === 'In use')
    .reduce((sum, uc) => sum + Number(uc.hours_saved_per_week), 0)
}

export default function Dashboard() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    supabase
      .from('use_cases')
      .select('id, status, hours_saved_per_week')
      .then(({ data, error: loadError }) => {
        if (cancelled) return
        if (loadError) {
          console.error('Could not load dashboard data:', loadError)
          setError('Could not load the dashboard. Please refresh the page.')
        } else {
          setRows(data)
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">Dashboard</h1>
        <p className="text-slate-600">How much time AI saves across the company.</p>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Hours saved per week"
          value={formatHours(totalHoursInUse(rows))}
          hint="Only use cases with status “In use”"
          loading={loading}
          error={!!error}
        />
      </div>
    </section>
  )
}
```

## 4. Card styling, loading and error states

All cards use `StatCard`. Do not hand-build a card with different classes. Create it like this if it is
missing:

```jsx
// One number on the manager dashboard.
export default function StatCard({ label, value, hint, loading = false, error = false }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      {loading ? (
        <div className="mt-2 h-8 w-24 animate-pulse rounded bg-slate-200" aria-label="Loading" />
      ) : error ? (
        <p className="mt-2 text-2xl font-semibold text-slate-400">—</p>
      ) : (
        <p className="mt-2 text-3xl font-semibold text-slate-800">{value}</p>
      )}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
```

- **Loading:** pass `loading` and the card shows a grey pulsing bar, never `0`. A `0` while loading looks
  like real data.
- **Error:** show the page-level `<ErrorMessage>` once at the top with a friendly text, and pass `error` so
  cards show "—". Log the real error with `console.error`.
- **Empty data** is not an error. `0` or `0 h/week` is a correct value when there are no matching rows.
- Colours and spacing match the rest of the app: `slate` text, white `rounded-xl` cards with
  `border-slate-200` and `shadow-sm`, and `indigo` only for links and buttons. Put cards in the existing grid,
  `grid gap-4 sm:grid-cols-2 lg:grid-cols-3`.

## 5. Finish

1. `npm run build` must pass. Fix every error before committing, because `main` must stay deployable.
2. If you can, check the card's number against the data. Compare it with a manual count in the Supabase
   Table Editor, or ask the user to.
3. Update `CLAUDE.md`. On first use, add `Dashboard.jsx` and `StatCard.jsx` to the folder structure and
   `/dashboard` (managers only) to Routes. For every card, add it to the dashboard card list in `CLAUDE.md`
   (create a "Dashboard cards" list there if it does not exist yet), one line per card with what it counts.
4. Commit on the feature branch with a clear message, for example
   `Add "Hours saved per week" card to manager dashboard`, ending with the attribution lines the session
   asks for. **Do not push** unless the user asks.
5. Tell the user what the card shows, which rule it follows (for example "only In use"), and how to check
   it locally: run `npm run dev`, log in as the demo manager and open `/dashboard`.
