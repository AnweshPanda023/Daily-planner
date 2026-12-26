import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { APP_TAGLINE } from '@/shared/constants/app'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { formatLongDate, formatShortDate, getGreeting, localDateFromIso } from '@/shared/utils/date'
import { todayLocalDate } from '@/shared/utils/today'

export function DashboardPage() {
  const services = useServices()
  const now = new Date()
  const today = todayLocalDate()
  const metricsState = useAsyncData(
    () => services.dashboard.getMetrics(today),
    [services, today],
  )

  const metrics = metricsState.data

  return (
    <div className="space-y-6">
      <PageHeader
        title={getGreeting(now)}
        description={`${formatLongDate(now)} · ${APP_TAGLINE}`}
      />
      {metricsState.loading ? <LoadingState label="Loading dashboard" /> : null}
      {metricsState.error ? (
        <p className="text-sm text-[var(--danger)]">{metricsState.error}</p>
      ) : null}
      {metrics ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <p className="text-sm text-[var(--muted)]">Today</p>
              <p className="mt-2 text-3xl font-semibold">{metrics.todayTotal}</p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--muted)]">Completed</p>
              <p className="mt-2 text-3xl font-semibold">{metrics.todayCompleted}</p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--muted)]">Pending</p>
              <p className="mt-2 text-3xl font-semibold">{metrics.todayPending}</p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--muted)]">Completion</p>
              <p className="mt-2 text-3xl font-semibold">{metrics.completionPercent}%</p>
            </Card>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="text-sm font-semibold">Today&apos;s priority tasks</h2>
              {metrics.priorityTasks.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--muted)]">
                  No high-priority tasks for today.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {metrics.priorityTasks.map((task) => (
                    <li key={task.id}>
                      <Link to={`/tasks/${task.id}`} className="hover:underline">
                        {task.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <h2 className="text-sm font-semibold">Upcoming deadlines</h2>
              {metrics.upcomingDeadlines.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--muted)]">
                  No deadlines in the next 7 days.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {metrics.upcomingDeadlines.map((task) => (
                    <li key={task.id} className="flex justify-between gap-3 text-sm">
                      <Link to={`/tasks/${task.id}`} className="hover:underline">
                        {task.title}
                      </Link>
                      <span className="text-[var(--muted)]">
                        {task.dueDate
                          ? formatShortDate(localDateFromIso(task.dueDate))
                          : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Card>
            <h2 className="text-sm font-semibold">Habit completion</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {metrics.habitsCompleted} of {metrics.habitsTotal} habits completed today.
            </p>
          </Card>
          {metrics.todayTotal === 0 && metrics.habitsTotal === 0 ? (
            <EmptyState
              title="Your day is waiting"
              description="Create a task or habit to see live progress from IndexedDB."
            />
          ) : null}
        </>
      ) : null}
    </div>
  )
}
