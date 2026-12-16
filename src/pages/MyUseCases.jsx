import { useAuth } from '../context/AuthContext'

// Placeholder: the real list of use cases comes in a later feature.
export default function MyUseCases() {
  const { displayName } = useAuth()

  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-slate-800">My use cases</h1>
      <p className="text-slate-600">
        Welcome{displayName ? `, ${displayName}` : ''}! Your use cases will appear here soon.
      </p>
    </section>
  )
}
