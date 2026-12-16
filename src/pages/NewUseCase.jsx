import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import UseCaseForm from '../components/UseCaseForm'

export default function NewUseCase() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()

  async function handleCreate(fields) {
    // Only the 5 editable fields + user_id. status ('Idea') and
    // manager_comment are set by the database, never by this form.
    const { data, error } = await supabase
      .from('use_cases')
      .insert({ ...fields, user_id: user.id })
      .select('id')
      .single()

    if (error) {
      console.error('Could not create use case:', error)
      return 'Could not save the use case. Please try again.'
    }
    navigate(`/use-cases/${data.id}`, { replace: true })
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-slate-800">New use case</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <UseCaseForm
          defaultDepartmentId={profile?.department_id}
          submitLabel="Save use case"
          submittingLabel="Saving…"
          cancelTo="/use-cases"
          onSubmit={handleCreate}
        />
      </div>
    </section>
  )
}
