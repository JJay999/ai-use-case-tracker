import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useOwnUseCase } from '../hooks/useOwnUseCase'
import UseCaseForm from '../components/UseCaseForm'
import { ErrorMessage } from '../components/FormUi'
import { NotFound } from './UseCaseDetail'

export default function EditUseCase() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { useCase, loading, error } = useOwnUseCase(id)

  async function handleUpdate(fields) {
    // Only the 5 editable fields are sent, never status or manager_comment.
    // .select() returns the updated rows, so we can tell if the save really happened.
    const { data, error: saveError } = await supabase
      .from('use_cases')
      .update(fields)
      .eq('id', id)
      .select('id')

    if (saveError || data.length === 0) {
      if (saveError) console.error('Could not update use case:', saveError)
      return 'Could not save your changes. Please try again.'
    }
    navigate(`/use-cases/${id}`, { replace: true })
  }

  if (loading) return <p className="py-10 text-center text-slate-500">Loading…</p>
  if (error) return <ErrorMessage>{error}</ErrorMessage>
  if (!useCase) return <NotFound />

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-800">Edit use case</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <UseCaseForm
          initialValues={{
            title: useCase.title,
            problem: useCase.problem ?? '',
            ai_tool: useCase.ai_tool,
            department_id: useCase.department_id ?? '',
            hours_saved_per_week: String(useCase.hours_saved_per_week),
          }}
          submitLabel="Save changes"
          submittingLabel="Saving…"
          cancelTo={`/use-cases/${id}`}
          onSubmit={handleUpdate}
        />
      </div>
    </section>
  )
}
