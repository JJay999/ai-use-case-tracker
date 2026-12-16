import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useDepartments } from '../hooks/useDepartments'
import ReviewItem from '../components/ReviewItem'
import { ErrorMessage, inputClass } from '../components/FormUi'
import { STATUSES } from '../lib/useCaseOptions'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Author and department come from the linked tables (named by their foreign keys).
const SELECT = `
  id, user_id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at,
  author:profiles!use_cases_user_id_fkey(full_name),
  department:departments!use_cases_department_id_fkey(name)
`

// Manager page: every use case from every employee, with filters and review.
// RLS lets only managers read other people's use cases.
export default function Review() {
  const { departments, error: departmentsError } = useDepartments()

  // Filters live in the URL (?status=Testing&department=<id>), so a refresh keeps them.
  const [searchParams, setSearchParams] = useSearchParams()
  const statusParam = searchParams.get('status') ?? ''
  const departmentParam = searchParams.get('department') ?? ''
  const statusFilter = STATUSES.includes(statusParam) ? statusParam : ''
  const departmentFilter = UUID_PATTERN.test(departmentParam) ? departmentParam : ''

  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    let query = supabase.from('use_cases').select(SELECT).order('created_at', { ascending: false })
    if (statusFilter) query = query.eq('status', statusFilter)
    if (departmentFilter) query = query.eq('department_id', departmentFilter)

    query.then(({ data, error: loadError }) => {
      if (cancelled) return
      if (loadError) {
        console.error('Could not load use cases for review:', loadError)
        setError('Could not load the use cases. Please refresh the page.')
        setUseCases([])
      } else {
        setError('')
        setUseCases(data)
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [statusFilter, departmentFilter])

  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name, value)
    else next.delete(name)
    setSearchParams(next, { replace: true })
  }

  // After a save, update that one row in the list without reloading everything.
  function handleSaved(id, changes) {
    setUseCases((list) => list.map((uc) => (uc.id === id ? { ...uc, ...changes } : uc)))
  }

  const filtersActive = statusFilter || departmentFilter

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">Review use cases</h1>
        <p className="text-slate-600">All use cases from all employees, newest first.</p>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <div className="space-y-1 sm:w-48">
          <label htmlFor="filter-status" className="block text-sm font-medium text-slate-700">
            Status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => setFilter('status', e.target.value)}
            className={inputClass}
          >
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1 sm:w-56">
          <label htmlFor="filter-department" className="block text-sm font-medium text-slate-700">
            Department
          </label>
          <select
            id="filter-department"
            value={departmentFilter}
            onChange={(e) => setFilter('department', e.target.value)}
            className={inputClass}
            disabled={!!departmentsError}
          >
            <option value="">All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {filtersActive && (
          <button
            type="button"
            onClick={() => setSearchParams({}, { replace: true })}
            className="text-sm font-medium text-indigo-600 hover:underline sm:pb-2"
          >
            Clear filters
          </button>
        )}

        {!loading && !error && (
          <p className="text-sm text-slate-500 sm:ml-auto sm:pb-2">
            {useCases.length} use case{useCases.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      <ErrorMessage>{error || departmentsError}</ErrorMessage>

      {loading ? (
        <p className="py-10 text-center text-slate-500">Loading…</p>
      ) : !error && useCases.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-lg font-medium text-slate-800">
            {filtersActive ? 'No use cases match these filters' : 'No use cases yet'}
          </p>
          <p className="mt-1 text-slate-600">
            {filtersActive
              ? 'Try another status or department.'
              : 'When employees add use cases, they will appear here.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 shadow-sm">
          {useCases.map((uc) => (
            <ReviewItem key={uc.id} useCase={uc} onSaved={handleSaved} />
          ))}
        </ul>
      )}
    </section>
  )
}
