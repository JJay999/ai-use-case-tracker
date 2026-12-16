// Allowed values. These must match the checks in supabase/migrations/0001_schema.sql.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const MAX_HOURS_PER_WEEK = 168 // there are 168 hours in a week

export function formatHours(value) {
  const hours = Number(value)
  return `${hours.toLocaleString(undefined, { maximumFractionDigits: 1 })} h/week`
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
