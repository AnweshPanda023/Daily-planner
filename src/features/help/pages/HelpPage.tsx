import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'

export function HelpPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Help"
        description="Guides for using Momentum on this device."
      />
      <Card>
        <h2 className="text-sm font-semibold">User guide</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Download the Momentum user guide for task views, recurrence, the focus
          timer, habits, notes, backup, and offline use.
        </p>
        <a
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-white dark:text-[#042f2e]"
          href="/Momentum_User_Guide.pdf"
          download
        >
          Download user guide
        </a>
      </Card>
    </div>
  )
}
