import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDepartments } from '../hooks/useDepartments'
import { AI_TOOLS, MAX_HOURS_PER_WEEK } from '../lib/useCaseOptions'
import { ErrorMessage, Field, inputClass } from './FormUi'

const EMPTY = {
  title: '',
  problem: '',
  ai_tool: '',
  department_id: '',
  hours_saved_per_week: '',
}

function validate(values) {
  const errors = {}
  if (!values.title.trim()) errors.title = 'Please enter a title.'
  else if (values.title.trim().length > 150) errors.title = 'Keep the title under 150 characters.'

  if (!values.problem.trim()) errors.problem = 'Please describe the problem it solves.'

  if (!AI_TOOLS.includes(values.ai_tool)) errors.ai_tool = 'Please choose the AI tool you used.'

  if (!values.department_id) errors.department_id = 'Please choose a department.'

  const hoursText = String(values.hours_saved_per_week).trim()
  const hours = Number(hoursText)
  if (hoursText === '') errors.hours_saved_per_week = 'Please enter the hours saved per week (0 is fine).'
  else if (!Number.isFinite(hours)) errors.hours_saved_per_week = 'Please enter a number.'
  else if (hours < 0) errors.hours_saved_per_week = 'Hours saved cannot be negative.'
  else if (hours > MAX_HOURS_PER_WEEK)
    errors.hours_saved_per_week = `A week only has ${MAX_HOURS_PER_WEEK} hours.`

  return errors
}

function FieldError({ children }) {
  if (!children) return null
  return <p className="text-sm text-red-600">{children}</p>
}

// Used for both "New use case" and "Edit use case".
// onSubmit receives only the 5 editable fields, already cleaned up.
export default function UseCaseForm({
  initialValues,
  defaultDepartmentId,
  submitLabel,
  submittingLabel,
  cancelTo,
  onSubmit,
}) {
  const { departments, loading: loadingDepartments, error: departmentsError } = useDepartments()
  const [values, setValues] = useState({ ...EMPTY, ...initialValues })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // New use case: pre-select the user's own department once the profile has loaded.
  useEffect(() => {
    if (defaultDepartmentId) {
      setValues((v) => (v.department_id ? v : { ...v, department_id: defaultDepartmentId }))
    }
  }, [defaultDepartmentId])

  function update(field) {
    return (event) => {
      setValues((v) => ({ ...v, [field]: event.target.value }))
      if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitError('')

    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setSubmitError('Please fix the fields marked in red.')
      return
    }

    setSubmitting(true)
    const message = await onSubmit({
      title: values.title.trim(),
      problem: values.problem.trim(),
      ai_tool: values.ai_tool,
      department_id: values.department_id,
      hours_saved_per_week: Number(values.hours_saved_per_week),
    })
    // onSubmit returns an error message on failure (on success the page navigates away).
    if (message) {
      setSubmitError(message)
      setSubmitting(false)
    }
  }

  const inputWithError = (field) =>
    `${inputClass} ${errors[field] ? 'border-red-400 focus:border-red-500 focus:ring-red-200' : ''}`

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Field label="Title" id="title">
        <input
          id="title"
          type="text"
          value={values.title}
          onChange={update('title')}
          className={inputWithError('title')}
          disabled={submitting}
          maxLength={150}
          placeholder="e.g. Summarising customer emails"
        />
        <FieldError>{errors.title}</FieldError>
      </Field>

      <Field label="Problem it solves" id="problem">
        <textarea
          id="problem"
          rows={5}
          value={values.problem}
          onChange={update('problem')}
          className={inputWithError('problem')}
          disabled={submitting}
          placeholder="What was slow or difficult before, and how does AI help?"
        />
        <FieldError>{errors.problem}</FieldError>
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="AI tool used" id="ai_tool">
          <select
            id="ai_tool"
            value={values.ai_tool}
            onChange={update('ai_tool')}
            className={inputWithError('ai_tool')}
            disabled={submitting}
          >
            <option value="">Choose a tool</option>
            {AI_TOOLS.map((tool) => (
              <option key={tool} value={tool}>
                {tool}
              </option>
            ))}
          </select>
          <FieldError>{errors.ai_tool}</FieldError>
        </Field>

        <Field label="Department" id="department_id">
          <select
            id="department_id"
            value={values.department_id ?? ''}
            onChange={update('department_id')}
            className={inputWithError('department_id')}
            disabled={submitting || loadingDepartments || !!departmentsError}
          >
            <option value="">
              {loadingDepartments ? 'Loading departments…' : 'Choose a department'}
            </option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
          <FieldError>{errors.department_id || departmentsError}</FieldError>
        </Field>
      </div>

      <Field label="Hours saved per week" id="hours_saved_per_week">
        <input
          id="hours_saved_per_week"
          type="number"
          inputMode="decimal"
          min="0"
          max={MAX_HOURS_PER_WEEK}
          step="0.5"
          value={values.hours_saved_per_week}
          onChange={update('hours_saved_per_week')}
          className={`${inputWithError('hours_saved_per_week')} sm:max-w-48`}
          disabled={submitting}
        />
        <p className="text-xs text-slate-500">Your best estimate. 0 or more, decimals allowed (e.g. 1.5).</p>
        <FieldError>{errors.hours_saved_per_week}</FieldError>
      </Field>

      <ErrorMessage>{submitError}</ErrorMessage>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          to={cancelTo}
          className="rounded-md border border-slate-300 px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}
