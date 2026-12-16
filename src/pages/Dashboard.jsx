import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StatCard from '../components/StatCard'
import { ErrorMessage } from '../components/FormUi'
import { formatHours, STATUSES } from '../lib/useCaseOptions'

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
      </div>
    </section>
  )
}
