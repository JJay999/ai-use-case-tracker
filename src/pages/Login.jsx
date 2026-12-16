import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { authErrorMessage } from '../lib/authErrors'
import { AuthCard, ErrorMessage, Field, buttonClass, inputClass } from '../components/FormUi'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }

    setSubmitting(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setSubmitting(false)

    if (signInError) {
      setError(authErrorMessage(signInError))
      return
    }

    navigate(location.state?.from || '/use-cases', { replace: true })
  }

  return (
    <div className="space-y-6">
      <AuthCard title="Log in">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field label="Email" id="email">
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              disabled={submitting}
            />
          </Field>

          <Field label="Password" id="password">
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              disabled={submitting}
            />
          </Field>

          <ErrorMessage>{error}</ErrorMessage>

          <button type="submit" className={buttonClass} disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-indigo-600 hover:underline">
            Sign up
          </Link>
        </p>
      </AuthCard>

      <section className="mx-auto w-full max-w-md rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
        <h2 className="mb-2 font-semibold text-amber-900">Demo manager account</h2>
        <p className="font-mono text-sm text-amber-900">email: manager@demo.com</p>
        <p className="font-mono text-sm text-amber-900">password: Manager123!</p>
      </section>
    </div>
  )
}
