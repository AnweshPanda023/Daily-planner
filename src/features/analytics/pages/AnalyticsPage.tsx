import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useServices } from '@/app/use-services'
import { Card } from '@/components/ui/Card'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { todayLocalDate } from '@/shared/utils/today'

export function AnalyticsPage() {
  const services = useServices()
  const today = todayLocalDate()
  const analyticsState = useAsyncData(
    () => services.analytics.getSnapshot(today),
    [services, today],
  )
  const snapshot = analyticsState.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Completion trends, habit consistency, and overdue work."
      />
      {analyticsState.loading ? <LoadingState label="Loading analytics" /> : null}
      {snapshot ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <p className="text-sm text-[var(--muted)]">Pending tasks</p>
              <p className="mt-2 text-3xl font-semibold">{snapshot.pendingCount}</p>
            </Card>
            <Card>
              <p className="text-sm text-[var(--muted)]">Overdue tasks</p>
              <p className="mt-2 text-3xl font-semibold">{snapshot.overdueCount}</p>
            </Card>
          </div>
          <Card>
            <h2 className="mb-4 text-sm font-semibold">Daily completion rate</h2>
            <div className="h-64" role="img" aria-label="Daily completion rate chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={snapshot.dailyCompletion}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="rate" stroke="var(--accent)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <h2 className="mb-4 text-sm font-semibold">Weekly completion trends</h2>
            <div className="h-64" role="img" aria-label="Weekly completion trend chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={snapshot.weeklyTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="weekStart" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="completed" fill="var(--accent)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <h2 className="mb-4 text-sm font-semibold">Tasks completed over time</h2>
            <div className="h-64" role="img" aria-label="Tasks completed over time chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={snapshot.completedOverTime}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="completed" stroke="var(--accent)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold">Habit consistency</h2>
            {snapshot.habitConsistency.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">No habits to measure yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {snapshot.habitConsistency.map((habit) => (
                  <li key={habit.habitId} className="flex justify-between text-sm">
                    <span>{habit.name}</span>
                    <span>
                      {habit.completedDays}/7 days · {habit.rate}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}
    </div>
  )
}
