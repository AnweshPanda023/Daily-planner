interface LoadingStateProps {
  label?: string
}

export function LoadingState({ label = 'Loading' }: LoadingStateProps) {
  return (
    <div
      className="flex min-h-40 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
      role="status"
      aria-live="polite"
    >
      <span className="text-sm text-[var(--muted)]">{label}…</span>
    </div>
  )
}
