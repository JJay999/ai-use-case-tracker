import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useOwnUseCase } from '../hooks/useOwnUseCase'
import StatusBadge from '../components/StatusBadge'
import { ErrorMessage } from '../components/FormUi'
import { formatDate, formatHours } from '../lib/useCaseOptions'

export function NotFound() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
      <p className="text-lg font-medium text-slate-800">Use case not found</p>
      <p className="mt-1 text-slate-600">It may have been deleted, or it is not one of yours.</p>
      <Link to="/use-cases" className="mt-4 inline-block font-medium text-indigo-600 hover:underline">
        ← Back to my use cases
      </Link>
    </div>
  )
}

function Detail({ label, children }) {
  return (
    <div className="space-y-1">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="text-slate-800">{children}</dd>
    </div>
  )
}

export default function UseCaseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { useCase, loading, error } = useOwnUseCase(id)

  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function handleDelete() {
    setDeleting(true)
    setDeleteError('')
    // .select() returns the deleted rows, so we can tell if anything was really deleted.
    const { data, error: delError } = await supabase
      .from('use_cases')
      .delete()
      .eq('id', id)
      .select('id')

    if (delError || data.length === 0) {
      if (delError) console.error('Could not delete use case:', delError)
      setDeleteError('Could not delete the use case. Please try again.')
      setDeleting(false)
      return
    }
    navigate('/use-cases', { replace: true })
  }

  if (loading) return <p className="py-10 text-center text-slate-500">Loading…</p>
  if (error) return <ErrorMessage>{error}</ErrorMessage>
  if (!useCase) return <NotFound />

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <Link to="/use-cases" className="text-sm font-medium text-indigo-600 hover:underline">
        ← Back to my use cases
      </Link>

      <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-800">{useCase.title}</h1>
          <StatusBadge status={useCase.status} />
        </div>

        <dl className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Detail label="Problem it solves">
              <span className="whitespace-pre-line">{useCase.problem || '—'}</span>
            </Detail>
          </div>
          <Detail label="AI tool used">{useCase.ai_tool}</Detail>
          <Detail label="Department">{useCase.department?.name ?? '—'}</Detail>
          <Detail label="Hours saved per week">{formatHours(useCase.hours_saved_per_week)}</Detail>
          <Detail label="Created">{formatDate(useCase.created_at)}</Detail>
        </dl>

        {/* Set by a manager. Shown read-only: there are no inputs for these. */}
        <div className="space-y-3 rounded-lg bg-slate-50 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Manager review</h2>
          <dl className="space-y-3">
            <Detail label="Status">
              <StatusBadge status={useCase.status} />
            </Detail>
            <Detail label="Manager comment">
              {useCase.manager_comment ? (
                <span className="whitespace-pre-line">{useCase.manager_comment}</span>
              ) : (
                <span className="italic text-slate-500">No comment yet</span>
              )}
            </Detail>
          </dl>
        </div>

        <ErrorMessage>{deleteError}</ErrorMessage>

        {confirmingDelete ? (
          <div
            role="alertdialog"
            aria-labelledby="delete-question"
            className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <p id="delete-question" className="font-medium text-red-800">
              Are you sure? This use case will be deleted permanently.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
            <Link
              to={`/use-cases/${useCase.id}/edit`}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Edit
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
