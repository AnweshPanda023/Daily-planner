import { useEffect } from 'react'
import { useToastStore } from '@/shared/stores/toastStore'
import { cn } from '@/shared/utils/cn'

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts)
  const dismiss = useToastStore((state) => state.dismiss)

  useEffect(() => {
    if (toasts.length === 0) return
    const timers = toasts.map((toast) =>
      window.setTimeout(() => dismiss(toast.id), 4000),
    )
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [toasts, dismiss])

  if (toasts.length === 0) {
    return null
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6"
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow)]',
            toast.tone === 'error' && 'border-[var(--danger)]',
          )}
          role="status"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[var(--text)]">{toast.title}</p>
              {toast.description ? (
                <p className="mt-1 text-sm text-[var(--muted)]">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              className="min-h-11 min-w-11 text-sm text-[var(--muted)]"
              onClick={() => dismiss(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
            >
              Close
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
