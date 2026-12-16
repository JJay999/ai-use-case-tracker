import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

// Loads one of the logged-in user's own use cases (with its department name).
// useCase is null when it does not exist or belongs to someone else.
export function useOwnUseCase(id) {
  const { user } = useAuth()
  const [useCase, setUseCase] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    supabase
      .from('use_cases')
      .select(
        'id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, updated_at, department:departments(name)',
      )
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error: loadError }) => {
        if (cancelled) return
        if (loadError) {
          console.error('Could not load use case:', loadError)
          // An id that is not a valid uuid also ends up here.
          setError(loadError.code === '22P02' ? '' : 'Could not load this use case. Please refresh the page.')
          setUseCase(null)
        } else {
          setError('')
          setUseCase(data)
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, user.id])

  return { useCase, loading, error }
}
