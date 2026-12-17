// Seeds 17 sample use cases so the manager dashboard shows real numbers.
//
// Works exactly like the app: anon key from .env + supabase-js, logged in as each user,
// so RLS and the guard triggers apply. It NEVER uses the service_role key.
//
//   1. As the manager: read all existing titles (managers can read every use case).
//   2. As each user: insert their use cases whose title does not exist yet.
//      (The guard trigger saves new employee use cases as 'Idea' without a comment.)
//   3. As the manager: set status + manager_comment on the rows inserted in this run.
//
// Run: npm run seed   (or: node scripts/seed-sample-data.mjs)
// Safe to run again: existing titles are skipped and existing rows are never changed.
// Passwords can be overridden with SEED_EMPLOYEE1_PASSWORD, SEED_EMPLOYEE2_PASSWORD,
// SEED_MANAGER_PASSWORD.

import { createClient } from '@supabase/supabase-js'

try {
  process.loadEnvFile('.env')
} catch {
  // No .env file: fall back to variables already set in the environment.
}

const url = process.env.VITE_SUPABASE_URL
const anonKey = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill them in.')
  process.exit(1)
}

const USERS = {
  employee1: {
    email: 'employee1@test.com',
    password: process.env.SEED_EMPLOYEE1_PASSWORD ?? 'test1234',
  },
  employee2: {
    email: 'employee2@test.com',
    password: process.env.SEED_EMPLOYEE2_PASSWORD ?? 'test1234',
  },
  manager: {
    email: 'manager@demo.com',
    password: process.env.SEED_MANAGER_PASSWORD ?? 'Manager123!',
  },
}

// prettier-ignore
const SAMPLES = [
  // In use
  { user: 'employee1', department: 'Sales', title: 'Drafting follow-up emails after client calls',
    problem: 'Writing a personal follow-up email after every sales call took 10-15 minutes each.',
    ai_tool: 'ChatGPT', hours: 4, status: 'In use',
    comment: 'Great time saver. Keep checking prices and dates before sending.' },
  { user: 'employee1', department: 'Sales', title: 'Summarising CRM notes before account reviews',
    problem: 'Before quarterly account reviews I had to read months of scattered CRM notes per client.',
    ai_tool: 'Claude', hours: 3, status: 'In use',
    comment: 'Approved. Do not paste contract values into the prompt.' },
  { user: 'employee2', department: 'Marketing', title: 'First drafts of social media posts',
    problem: 'Coming up with several post variants per campaign every week was slow and repetitive.',
    ai_tool: 'ChatGPT', hours: 3.5, status: 'In use',
    comment: 'Approved. Final wording still goes through brand review.' },
  { user: 'employee2', department: 'Marketing', title: 'Turning webinar recordings into blog articles',
    problem: 'Webinar content was rarely reused because writing an article from a recording took most of a day.',
    ai_tool: 'Claude', hours: 5, status: 'In use',
    comment: 'Excellent reuse of content. Share the prompt with the team.' },
  { user: 'employee1', department: 'Finance', title: 'Explaining budget variances in the monthly report',
    problem: 'Writing the commentary for every budget line that was over or under plan took hours each month.',
    ai_tool: 'Copilot', hours: 6, status: 'In use',
    comment: 'Works well inside Excel. Numbers must still be checked by the controller.' },
  { user: 'employee2', department: 'HR', title: 'Writing job descriptions from hiring manager notes',
    problem: 'Hiring managers send rough bullet points and turning them into a full job ad took a long time.',
    ai_tool: 'Gemini', hours: 2.5, status: 'In use',
    comment: 'Approved. Check every ad for inclusive language before publishing.' },
  { user: 'manager', department: 'IT', title: 'Writing PowerShell scripts for routine admin tasks',
    problem: 'Small admin tasks like bulk user updates were done by hand because writing scripts took too long.',
    ai_tool: 'Copilot', hours: 8, status: 'In use',
    comment: 'Approved. Scripts must be tested on a test account first.' },
  { user: 'employee1', department: 'IT', title: 'Answering common helpdesk questions',
    problem: 'The helpdesk answered the same password and VPN questions many times a week.',
    ai_tool: 'Other', hours: 7, status: 'In use',
    comment: 'Approved for the internal knowledge-base assistant only.' },
  { user: 'employee2', department: 'Finance', title: 'Matching unclear bank transactions to invoices',
    problem: 'Transactions with vague references had to be matched to invoices manually at month end.',
    ai_tool: 'Claude', hours: 4.5, status: 'In use',
    comment: 'Approved. Keep a human check before booking.' },
  { user: 'manager', department: 'HR', title: 'Summarising employee survey comments',
    problem: 'Hundreds of open survey comments had to be read and grouped into themes by hand.',
    ai_tool: 'ChatGPT', hours: 3, status: 'In use',
    comment: 'Approved. Only use the anonymised export.' },

  // Testing
  { user: 'employee1', department: 'Sales', title: 'Preparing call briefs from public company news',
    problem: 'Researching a prospect before a first call took about 30 minutes.',
    ai_tool: 'Gemini', hours: 2, status: 'Testing',
    comment: 'Test for two weeks and compare the briefs with manual research.' },
  { user: 'employee2', department: 'IT', title: 'Generating unit tests for legacy code',
    problem: 'Old internal tools have almost no tests, so every change is risky.',
    ai_tool: 'Copilot', hours: 5, status: 'Testing',
    comment: 'Promising. Report how many generated tests needed fixes.' },
  { user: 'manager', department: 'Marketing', title: 'Translating product pages into German and French',
    problem: 'External translation of every product page update took days and cost money.',
    ai_tool: 'Other', hours: 4, status: 'Testing',
    comment: 'Testing with DeepL. A native speaker must review before publishing.' },

  // Idea (not reviewed yet, so no comment)
  { user: 'employee1', department: 'HR', title: 'Drafting onboarding plans for new hires',
    problem: 'Every new hire needs a first-week plan and managers write each one from scratch.',
    ai_tool: 'Claude', hours: 2, status: 'Idea', comment: null },
  { user: 'employee2', department: 'Sales', title: 'Cleaning up duplicate contacts in the CRM',
    problem: 'The CRM has many duplicate contacts with slightly different spellings.',
    ai_tool: 'ChatGPT', hours: 1.5, status: 'Idea', comment: null },

  // Rejected
  { user: 'employee2', department: 'Finance', title: 'Uploading payroll files for analysis',
    problem: 'Analysing salary trends across departments takes a lot of spreadsheet work.',
    ai_tool: 'ChatGPT', hours: 3, status: 'Rejected',
    comment: 'Rejected: payroll data must not be uploaded to external AI tools.' },
  { user: 'employee1', department: 'Marketing', title: 'Generating images for the print catalogue',
    problem: 'Buying stock photos for every catalogue page is expensive.',
    ai_tool: 'Gemini', hours: 1, status: 'Rejected',
    comment: 'Rejected for now: unclear image rights for printed material.' },
]

// A fresh client per login, so sessions never mix. Nothing is stored on disk.
async function signIn(key) {
  const { email, password } = USERS[key]
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Could not log in as ${email}: ${error.message}`)
  return { client, userId: data.user.id, email }
}

async function main() {
  // Departments are readable by everyone.
  const manager = await signIn('manager')
  const { data: departments, error: depError } = await manager.client
    .from('departments')
    .select('id, name')
  if (depError) throw new Error(`Could not load departments: ${depError.message}`)
  const departmentId = new Map(departments.map((d) => [d.name, d.id]))
  for (const s of SAMPLES) {
    if (!departmentId.has(s.department)) throw new Error(`Department "${s.department}" not found.`)
  }

  // Existing titles, read as the manager (RLS lets managers read every use case).
  const { data: existing, error: existingError } = await manager.client
    .from('use_cases')
    .select('title')
  if (existingError) throw new Error(`Could not read existing use cases: ${existingError.message}`)
  const existingTitles = new Set(existing.map((uc) => uc.title))

  // Insert per user, logged in as that user (only the 5 editable fields + user_id, like the app).
  const inserted = [] // { id, sample }
  let skipped = 0
  for (const key of ['employee1', 'employee2', 'manager']) {
    const todo = SAMPLES.filter((s) => s.user === key && !existingTitles.has(s.title))
    skipped += SAMPLES.filter((s) => s.user === key).length - todo.length
    if (todo.length === 0) {
      console.log(`${USERS[key].email}: nothing new to insert`)
      continue
    }
    const session = key === 'manager' ? manager : await signIn(key)
    const { data, error } = await session.client
      .from('use_cases')
      .insert(
        todo.map((s) => ({
          user_id: session.userId,
          title: s.title,
          problem: s.problem,
          ai_tool: s.ai_tool,
          department_id: departmentId.get(s.department),
          hours_saved_per_week: s.hours,
        })),
      )
      .select('id, title')
    if (error) throw new Error(`Insert as ${session.email} failed: ${error.message}`)
    for (const row of data) inserted.push({ id: row.id, sample: todo.find((s) => s.title === row.title) })
    console.log(`${session.email}: inserted ${data.length} use case(s)`)
    if (session !== manager) await session.client.auth.signOut()
  }

  // Review as the manager: only status + manager_comment, only rows inserted in this run.
  let reviewed = 0
  for (const { id, sample } of inserted) {
    if (sample.status === 'Idea' && !sample.comment) continue
    const { data, error } = await manager.client
      .from('use_cases')
      .update({ status: sample.status, manager_comment: sample.comment })
      .eq('id', id)
      .select('id')
    if (error) throw new Error(`Review of "${sample.title}" failed: ${error.message}`)
    // RLS hides a refused update as "0 rows changed", so check that the row was updated.
    if (data.length !== 1) throw new Error(`Review of "${sample.title}" changed no row (is ${USERS.manager.email} a manager?)`)
    reviewed++
  }
  console.log(`${USERS.manager.email}: reviewed ${reviewed} use case(s)`)
  await manager.client.auth.signOut()

  console.log(`Done. Inserted ${inserted.length}, skipped ${skipped} (title already exists).`)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})
