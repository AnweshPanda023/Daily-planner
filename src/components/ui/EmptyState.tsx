import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-5 py-8">
      <h2 className="text-lg font-semibold text-[var(--text)]">{title}</h2>
      <p className="max-w-xl text-sm leading-6 text-[var(--muted)]">{description}</p>
      {action}
    </div>
  )
}
