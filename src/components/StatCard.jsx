// One number on the manager dashboard.
// Pass `children` instead of `value` for a small breakdown (for example a table).
export default function StatCard({ label, value, hint, loading = false, error = false, children }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      {loading ? (
        <div className="mt-2 h-8 w-24 animate-pulse rounded bg-slate-200" aria-label="Loading" />
      ) : error ? (
        <p className="mt-2 text-2xl font-semibold text-slate-400">—</p>
      ) : children ? (
        <div className="mt-2">{children}</div>
      ) : (
        <p className="mt-2 text-3xl font-semibold text-slate-800">{value}</p>
      )}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
