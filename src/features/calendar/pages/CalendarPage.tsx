import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import type { Task } from '@/domain/entities/task'
import { isTaskOnDate, tasksForDate } from '@/domain/services/task-day'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { cn } from '@/shared/utils/cn'
import {
  addDays,
  addMonths,
  eachDay,
  endOfMonth,
  endOfWeek,
  formatLongDate,
  parseLocalDate,
  startOfMonth,
  startOfWeek,
  toLocalDateString,
} from '@/shared/utils/date'
import { todayLocalDate } from '@/shared/utils/today'

type CalendarView = 'day' | 'week' | 'month'

export function CalendarPage() {
  const services = useServices()
  const today = todayLocalDate()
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
  const selectedTasks = tasksForDate(tasks, selectedDate)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Calendar"
        description="Daily, weekly, and monthly views of scheduled tasks."
      />
      <div className="grid grid-cols-3 rounded-2xl bg-[var(--surface-muted)] p-1">
        {(['day', 'week', 'month'] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={cn(
              'min-h-11 rounded-xl text-sm font-medium capitalize',
              view === option
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow)]'
                : 'text-[var(--muted)]',
            )}
            onClick={() => setView(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          onClick={() => shift(-1)}
          aria-label={`Previous ${view}`}
        >
          Previous
        </Button>
        <p className="text-center text-sm font-medium">{formatLongDate(cursor)}</p>
        <Button
          variant="secondary"
          onClick={() => shift(1)}
          aria-label={`Next ${view}`}
        >
          Next
        </Button>
      </div>
      {tasksState.loading ? <LoadingState label="Loading calendar" /> : null}

      {view === 'month' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--muted)]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const date = toLocalDateString(day)
              const dayTasks = tasksForDate(tasks, date)
              const hasPending = dayTasks.some((task) => task.status === 'pending')
              const hasCompleted = dayTasks.some((task) => task.status === 'completed')
              return (
                <button
                  key={date}
                  type="button"
                  className={cn(
                    'flex min-h-12 flex-col items-center rounded-xl border px-1 py-1 text-xs',
                    date === selectedDate
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-transparent',
                    day.getMonth() === cursor.getMonth()
                      ? 'text-[var(--text)]'
                      : 'text-[var(--muted)]',
                    date === today ? 'font-semibold' : '',
                  )}
                  onClick={() => setCursor(day)}
                >
                  {day.getDate()}
                  <span className="mt-1 flex gap-0.5">
                    {hasPending ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                    ) : null}
                    {hasCompleted ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--muted)]" />
                    ) : null}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {view === 'week' ? (
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const date = toLocalDateString(day)
            const count = tasks.filter((task) => isTaskOnDate(task, date)).length
            return (
              <button
                key={date}
                type="button"
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center rounded-xl border text-xs',
                  date === selectedDate
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)]',
                  date === today ? 'font-semibold text-[var(--accent)]' : '',
                )}
                onClick={() => setCursor(day)}
              >
                <span>{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                <span className="text-sm">{day.getDate()}</span>
                <span className="text-[var(--muted)]">{count}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">
          {formatLongDate(parseLocalDate(selectedDate))}
        </h2>
        {selectedTasks.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No scheduled tasks</p>
        ) : (
          <ul className="space-y-2">
            {selectedTasks.map((task) => (
              <CalendarTaskRow key={task.id} task={task} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function CalendarTaskRow({ task }: { task: Task }) {
  return (
    <li>
      <Link
        to={`/tasks/${task.id}`}
        className="flex min-h-12 items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm hover:bg-[var(--surface-muted)]"
      >
        <span className={task.status === 'completed' ? 'line-through' : ''}>
          {task.title}
        </span>
        <span className="text-[var(--muted)]">{task.status}</span>
      </Link>
    </li>
  )
}
