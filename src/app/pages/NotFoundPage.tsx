import { Link } from 'react-router'
import { EmptyState } from '@/components/ui/EmptyState'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center">
      <EmptyState
        title="Page not found"
        description="That route is not part of Momentum. Return to the dashboard to continue."
        action={
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-white dark:text-[#042f2e]"
          >
            Back to dashboard
          </Link>
        }
      />
    </div>
  )
}
