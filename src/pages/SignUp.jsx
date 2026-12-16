import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { authErrorMessage } from '../lib/authErrors'
import {
  AuthCard,
  ErrorMessage,
  Field,
  SuccessMessage,
  buttonClass,
  inputClass,
} from '../components/FormUi'

const MIN_PASSWORD_LENGTH = 6

export default function SignUp() {
  const navigate = useNavigate()

  const [departments, setDepartments] = useState([])
  const [departmentsError, setDepartmentsError] = useState('')
  const [loadingDepartments, setLoadingDepartments] = useState(true)

  const [fullName, setFullName] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Load the department dropdown (readable without login, see 0003_rls.sql).
  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error: loadError }) => {
        if (loadError) {
          // Shows the real reason in the browser console (F12), e.g. "Invalid API key".
          console.error('Could not load departments:', loadError)
          setDepartmentsError('Could not load the departments. Please refresh the page.')
        } else {
          setDepartments(data)
        }
        setLoadingDepartments(false)
      })
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!fullName.trim()) return setError('Please enter your full name.')
    if (!departmentId) return setError('Please choose your department.')
    if (!email.trim()) return setError('Please enter your email.')
    if (password.length < MIN_PASSWORD_LENGTH) {
      return setError(`The password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
    }

    setSubmitting(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        // The database trigger reads these to create the profile.
        data: { full_name: fullName.trim(), department_id: departmentId },
      },
    })
    setSubmitting(false)

    if (signUpError) {
      setError(authErrorMessage(signUpError))
      return
    }

    // With email confirmation on, Supabase hides an existing email by returning
    // a user with no identities instead of an error.
    if (data.user && data.user.identities?.length === 0) {
      setError('An account with this email already exists. Please log in instead.')
      return
    }

    if (data.session) {
      // Email confirmation is off: the user is logged in right away.
      navigate('/use-cases', { replace: true })
      return
    }

    setSuccess(
      'Account created! Check your email and click the confirmation link, then log in.',
    )
    setPassword('')
  }

  return (
    <AuthCard title="Create an account">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Full name" id="fullName">
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
            disabled={submitting}
          />
        </Field>

        <Field label="Department" id="department">
          <select
            id="department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className={inputClass}
            disabled={submitting || loadingDepartments || !!departmentsError}
          >
            <option value="">
              {loadingDepartments ? 'Loading departments…' : 'Choose your department'}
            </option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </Field>
        <ErrorMessage>{departmentsError}</ErrorMessage>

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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            disabled={submitting}
          />
          <p className="text-xs text-slate-500">At least {MIN_PASSWORD_LENGTH} characters.</p>
        </Field>

        <ErrorMessage>{error}</ErrorMessage>
        <SuccessMessage>{success}</SuccessMessage>

        <button type="submit" className={buttonClass} disabled={submitting || !!departmentsError}>
          {submitting ? 'Creating account…' : 'Sign up'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
