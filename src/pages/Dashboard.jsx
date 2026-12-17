import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StatCard from '../components/StatCard'
import { ErrorMessage } from '../components/FormUi'
import { useDepartments } from '../hooks/useDepartments'
import { AI_TOOLS, formatHours, STATUSES } from '../lib/useCaseOptions'

// Hours saved only count use cases that are actually 'In use'.
function totalHoursInUse(rows) {
  return rows
    .filter((uc) => uc.status === 'In use')
    .reduce((sum, uc) => sum + Number(uc.hours_saved_per_week), 0)
}

// Number of use cases per status (all use cases), in the order of STATUSES.
function countByStatus(rows) {
  return STATUSES.map((status) => ({
    status,
    count: rows.filter((uc) => uc.status === status).length,
  }))
}

// Hours saved per week per department. Like the total, only 'In use' use cases count.
// Every department is listed (0 if nothing is in use there); use cases without a
// department are added as "No department" when they save hours. Highest first.
function hoursByDepartment(rows, departments) {
  const totals = new Map(departments.map((d) => [d.id, { name: d.name, hours: 0 }]))
  let noDepartment = 0
  for (const uc of rows) {
    if (uc.status !== 'In use') continue
    const hours = Number(uc.hours_saved_per_week)
    if (!uc.department_id) {
      noDepartment += hours
      continue
    }
    if (!totals.has(uc.department_id)) {
      totals.set(uc.department_id, { name: uc.department?.name ?? 'Unknown', hours: 0 })
    }
    totals.get(uc.department_id).hours += hours
  }
  const list = [...totals.values()]
  if (noDepartment > 0) list.push({ name: 'No department', hours: noDepartment })
  return list.sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name))
}

// Number of use cases per AI tool (all statuses), most used first.
// Every tool from AI_TOOLS is listed; ties keep the AI_TOOLS order.
function countByTool(rows) {
  return AI_TOOLS.map((tool) => ({
    tool,
    count: rows.filter((uc) => uc.ai_tool === tool).length,
  })).sort((a, b) => b.count - a.count)
}

// Small two-column table used by the breakdown cards.
function BreakdownTable({ items }) {
  return (
    <table className="w-full text-sm">
      <tbody>
        {items.map(({ label, value }) => (
          <tr key={label} className="border-t border-slate-100 first:border-t-0">
            <td className="py-1.5 text-slate-600">{label}</td>
            <td className="py-1.5 text-right font-semibold text-slate-800">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Manager page: company-wide numbers. RLS lets only managers read everyone's use cases.
export default function Dashboard() {
  const {
    departments,
    loading: departmentsLoading,
    error: departmentsError,
  } = useDepartments()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    supabase
      .from('use_cases')
      .select(
        'id, status, ai_tool, hours_saved_per_week, department_id, department:departments!use_cases_department_id_fkey(name)',
      )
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

      <ErrorMessage>{error || departmentsError}</ErrorMessage>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Hours saved per week"
          value={formatHours(totalHoursInUse(rows))}
          hint="Only use cases with status “In use”"
          loading={loading}
          error={!!error}
        />

        <StatCard
          label="Use cases per status"
          hint={`${rows.length.toLocaleString()} use cases in total`}
          loading={loading}
          error={!!error}
        >
          <BreakdownTable
            items={countByStatus(rows).map(({ status, count }) => ({
              label: status,
              value: count.toLocaleString(),
            }))}
          />
        </StatCard>

        <StatCard
          label="Hours saved per week by department"
          hint="Only use cases with status “In use”"
          loading={loading || departmentsLoading}
          error={!!error || !!departmentsError}
        >
          <BreakdownTable
            items={hoursByDepartment(rows, departments).map(({ name, hours }) => ({
              label: name,
              value: formatHours(hours),
            }))}
          />
        </StatCard>

        <StatCard
          label="Most used AI tools"
          hint="Number of use cases per tool, all statuses"
          loading={loading}
          error={!!error}
        >
          <BreakdownTable
            items={countByTool(rows).map(({ tool, count }) => ({
              label: tool,
              value: count.toLocaleString(),
            }))}
          />
        </StatCard>
      </div>
    </section>
  )
}
