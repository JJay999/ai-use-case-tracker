import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

// Loads all departments (id, name), sorted by name.
// Readable by everyone, also before login (see 0003_rls.sql).
export function useDepartments() {
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error: loadError }) => {
        if (cancelled) return
        if (loadError) {
          // Shows the real reason in the browser console (F12), e.g. "Invalid API key".
          console.error('Could not load departments:', loadError)
          setError('Could not load the departments. Please refresh the page.')
        } else {
          setDepartments(data)
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { departments, loading, error }
}
