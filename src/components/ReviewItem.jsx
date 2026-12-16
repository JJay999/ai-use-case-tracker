import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import StatusBadge from './StatusBadge'
import { ErrorMessage, Field, SuccessMessage, inputClass } from './FormUi'
import { STATUSES, formatDate, formatHours } from '../lib/useCaseOptions'

const MAX_COMMENT_LENGTH = 1000
const PREVIEW_LENGTH = 90

function shorten(text, max = PREVIEW_LENGTH) {
  if (!text) return ''
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text
}

function saveErrorMessage(error) {
  // 42501 = refused by RLS or by the guard trigger in 0002_triggers.sql.
  if (error?.code === '42501') {
    return 'You are not allowed to review this use case. Only managers can change status and comment.'
  }
  if (error?.code === '23514') return 'That status is not allowed.'
  return 'Could not save the review. Please try again.'
}

// One use case in the manager's list. "Review" expands it to show the details
// and a small form that changes ONLY status and manager_comment.
export default function ReviewItem({ useCase, onSaved }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const changed =
    status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  function toggle() {
    if (open) {
      // Closing throws away unsaved changes.
      setStatus(useCase.status)
      setComment(useCase.manager_comment ?? '')
      setError('')
      setSuccess('')
    }
    setOpen(!open)
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!STATUSES.includes(status)) return setError('Please choose a status.')
    if (comment.length > MAX_COMMENT_LENGTH) {
      return setError(`Keep the comment under ${MAX_COMMENT_LENGTH} characters.`)
    }

    setSaving(true)
    // Only these two columns are sent. The database also blocks a manager
    // from changing anything else on other people's use cases.
    const { data, error: saveError } = await supabase
      .from('use_cases')
      .update({ status, manager_comment: comment.trim() || null })
      .eq('id', useCase.id)
      .select('status, manager_comment, updated_at')
    setSaving(false)

    if (saveError || data.length === 0) {
      if (saveError) console.error('Could not save review:', saveError)
      setError(
        saveError ? saveErrorMessage(saveError) : 'This use case was not found. It may have been deleted.',
      )
      return
    }

    onSaved(useCase.id, data[0])
    setComment(data[0].manager_comment ?? '')
    setSuccess('Review saved.')
  }

  const meta = [
    useCase.author?.full_name || 'Unknown author',
    useCase.department?.name || 'No department',
    useCase.ai_tool,
    formatHours(useCase.hours_saved_per_week),
  ]

  return (
    <li className="bg-white">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="font-medium text-slate-800">{useCase.title}</p>
          <p className="text-sm text-slate-500">{meta.join(' · ')}</p>
          <p className="text-sm text-slate-600" title={useCase.manager_comment ?? ''}>
            {useCase.manager_comment ? (
              <>
                <span className="text-slate-500">Comment: </span>
                {shorten(useCase.manager_comment)}
              </>
            ) : (
              <span className="italic text-slate-400">No comment yet</span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <StatusBadge status={useCase.status} />
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {open ? 'Close' : 'Review'}
          </button>
        </div>
      </div>

      {open && (
        <div className="space-y-5 border-t border-slate-100 bg-slate-50 px-4 py-5">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Problem it solves</p>
            <p className="whitespace-pre-line text-slate-800">{useCase.problem}</p>
            <p className="pt-1 text-xs text-slate-500">Created {formatDate(useCase.created_at)}</p>
          </div>

          <form onSubmit={handleSave} className="space-y-4" noValidate>
            <div className="sm:max-w-56">
              <Field label="Status" id={`status-${useCase.id}`}>
                <select
                  id={`status-${useCase.id}`}
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value)
                    setSuccess('')
                  }}
                  className={inputClass}
                  disabled={saving}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Manager comment" id={`comment-${useCase.id}`}>
              <textarea
                id={`comment-${useCase.id}`}
                rows={3}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value)
                  setSuccess('')
                }}
                maxLength={MAX_COMMENT_LENGTH}
                className={inputClass}
                disabled={saving}
                placeholder="Short feedback for the employee (optional)"
              />
              <p className="text-xs text-slate-500">
                {comment.length}/{MAX_COMMENT_LENGTH} characters
              </p>
            </Field>

            <ErrorMessage>{error}</ErrorMessage>
            <SuccessMessage>{success}</SuccessMessage>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving || !changed}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </li>
  )
}
