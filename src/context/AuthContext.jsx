import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

// Keeps track of the logged-in user (session) and their row in `profiles`.
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  // The profile together with the user id it belongs to, so we can tell
  // when the profile of the current user is still loading.
  const [profileState, setProfileState] = useState({ userId: null, data: null })
  const [loading, setLoading] = useState(true)

  // 1. Load the current session once, then listen for login / logout.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      // Do not call other Supabase functions inside this callback (it can hang);
      // the profile is loaded in the effect below instead.
      setSession(newSession)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  // 2. Whenever the user changes, load their profile (RLS: only their own row).
  const userId = session?.user?.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('id, full_name, department_id, role')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Could not load profile:', error.message)
        setProfileState({ userId, data: data ?? null })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const user = session?.user ?? null
  const profile = userId && profileState.userId === userId ? profileState.data : null
  const profileLoading = !!userId && profileState.userId !== userId
  // For showing or hiding manager pages only (UX). The database decides what a manager may do.
  const isManager = profile?.role === 'manager'
  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email || ''

  const value = {
    session,
    user,
    profile,
    profileLoading,
    isManager,
    displayName,
    loading,
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
