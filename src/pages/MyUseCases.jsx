import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import StatusBadge from '../components/StatusBadge'
import { ErrorMessage } from '../components/FormUi'
import { formatHours } from '../lib/useCaseOptions'

const newButtonClass =
  'inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700'

export default function MyUseCases() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    // Filter on user_id: a manager may READ everyone's rows (RLS),
    // but this page only shows the user's own.
    supabase
      .from('use_cases')
      .select('id, title, ai_tool, hours_saved_per_week, status, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (cancelled) return
        if (loadError) {
          console.error('Could not load use cases:', loadError)
          setError('Could not load your use cases. Please refresh the page.')
        } else {
          setUseCases(data)
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user.id])

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-800">My use cases</h1>
        <Link to="/use-cases/new" className={newButtonClass}>
          + New use case
        </Link>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {loading ? (
        <p className="py-10 text-center text-slate-500">Loading…</p>
      ) : !error && useCases.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-lg font-medium text-slate-800">No use cases yet</p>
          <p className="mt-1 text-slate-600">
            Using AI to save time at work? Add your first use case and share how it helps.
          </p>
          <Link to="/use-cases/new" className={`${newButtonClass} mt-5`}>
            + Add your first use case
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {useCases.map((uc) => (
            <li key={uc.id}>
              <Link
                to={`/use-cases/${uc.id}`}
                className="flex flex-col gap-2 px-4 py-4 hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{uc.title}</p>
                  <p className="text-sm text-slate-500">
                    {uc.ai_tool} · {formatHours(uc.hours_saved_per_week)}
                  </p>
                </div>
                <StatusBadge status={uc.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
