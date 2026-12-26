import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import type { Task } from '@/domain/entities/task'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import {
  addDays,
  addMonths,
  eachDay,
  endOfMonth,
  endOfWeek,
  formatLongDate,
  startOfMonth,
  startOfWeek,
  toLocalDateString,
} from '@/shared/utils/date'

type CalendarView = 'day' | 'week' | 'month'

function tasksOnDate(tasks: Task[], date: string): Task[] {
  return tasks.filter((task) => task.scheduledDate === date)
}

export function CalendarPage() {
  const services = useServices()
  const [view, setView] = useState<CalendarView>('week')
  const [cursor, setCursor] = useState(() => new Date())
  const selectedDate = toLocalDateString(cursor)
  const tasksState = useAsyncData(
    () => services.tasks.list({ status: 'all', sortBy: 'dueDate' }),
    [services],
  )

  const days = useMemo(() => {
    if (view === 'day') return [cursor]
    if (view === 'week') return eachDay(startOfWeek(cursor), endOfWeek(cursor))
    return eachDay(startOfWeek(startOfMonth(cursor)), endOfWeek(endOfMonth(cursor)))
  }, [cursor, view])

  function shift(direction: number) {
    if (view === 'day') setCursor(addDays(cursor, direction))
    else if (view === 'week') setCursor(addDays(cursor, direction * 7))
    else setCursor(addMonths(cursor, direction))
  }

  const tasks = tasksState.data ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        description="Daily, weekly, and monthly views of scheduled tasks."
        actions={
          <div className="flex flex-wrap gap-2">
            {(['day', 'week', 'month'] as const).map((option) => (
              <Button
                key={option}
                variant={view === option ? 'primary' : 'secondary'}
                onClick={() => setView(option)}
              >
                {option === 'day'
                  ? 'Day'
                  : option === 'week'
                    ? 'Week'
                    : 'Month'}
              </Button>
            ))}
          </div>
        }
      />
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          onClick={() => shift(-1)}
          aria-label={`Previous ${view}`}
        >
          Previous
        </Button>
        <p className="text-sm font-medium">{formatLongDate(cursor)}</p>
        <Button
          variant="secondary"
          onClick={() => shift(1)}
          aria-label={`Next ${view}`}
        >
          Next
        </Button>
      </div>
      {tasksState.loading ? <LoadingState label="Loading calendar" /> : null}
      <div
        className={
          view === 'month'
            ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7'
            : 'grid gap-3'
        }
      >
        {days.map((day) => {
          const date = toLocalDateString(day)
          const dayTasks = tasksOnDate(tasks, date)
          return (
            <Card key={date} className={date === selectedDate ? 'ring-2 ring-[var(--accent)]' : ''}>
              <button
                type="button"
                className="text-left text-sm font-semibold"
                onClick={() => setCursor(day)}
              >
                {formatLongDate(day)}
              </button>
              {dayTasks.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--muted)]">No scheduled tasks</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {dayTasks.map((task) => (
                    <li key={task.id}>
                      <Link to={`/tasks/${task.id}`} className="text-sm hover:underline">
                        {task.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
