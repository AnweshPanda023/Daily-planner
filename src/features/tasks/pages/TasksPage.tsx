import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { fieldControlClassName } from '@/components/ui/Field'
import { LoadingState } from '@/components/ui/LoadingState'
import { TaskCard } from '@/features/tasks/components/TaskCard'
import type { Task } from '@/domain/entities/task'
import {
  isCompletedOnDate,
  isOverdueForToday,
  isTaskOnDate,
  isUnscheduledTask,
  tasksForDate,
} from '@/domain/services/task-day'
import { ConflictError, getErrorMessage } from '@/shared/errors/AppError'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'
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
import { cn } from '@/shared/utils/cn'

type TasksView = 'today' | 'week' | 'month'

const VIEW_KEY = 'momentum.tasksView'

function readSessionView(): TasksView {
  const stored = sessionStorage.getItem(VIEW_KEY)
  return stored === 'week' || stored === 'month' ? stored : 'today'
}

export function TasksPage() {
  const services = useServices()
  const pushToast = useToastStore((state) => state.push)
  const today = todayLocalDate()
  const [view, setView] = useState<TasksView>(readSessionView)
  const [search, setSearch] = useState('')
  const [completedOpen, setCompletedOpen] = useState(false)
  const [weekCursor, setWeekCursor] = useState(() => new Date())
  const [monthCursor, setMonthCursor] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(today)
  const [pendingTimerTaskId, setPendingTimerTaskId] = useState<string | null>(null)

  const tasksState = useAsyncData(
    () => services.tasks.list({ search, sortBy: 'dueDate' }),
    [services, search],
  )

  const tasks = tasksState.data ?? []

  function changeView(next: TasksView) {
    setView(next)
    sessionStorage.setItem(VIEW_KEY, next)
  }

  async function toggleTask(id: string, completed: boolean) {
    await services.tasks.setCompleted(id, completed)
    bumpDataRevision()
  }

  async function startTimer(taskId: string) {
    try {
      const active = await services.timer.getActive()
      if (active && active.session.taskId !== taskId) {
        setPendingTimerTaskId(taskId)
        return
      }
      await services.timer.start(taskId)
      bumpDataRevision()
    } catch (error) {
      if (error instanceof ConflictError) {
        setPendingTimerTaskId(taskId)
        return
      }
      pushToast({
        title: 'Could not start timer',
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  const todayPending = tasks.filter(
    (task) =>
      task.status === 'pending' &&
      task.skippedAt === undefined &&
      (isTaskOnDate(task, today) || isUnscheduledTask(task)) &&
      !isOverdueForToday(task, today),
  )
  const overdue = tasks.filter((task) => isOverdueForToday(task, today))
  const todayCompleted = tasks.filter((task) => isCompletedOnDate(task, today))
  const todayTotal = todayPending.length + overdue.length + todayCompleted.length
  const progress =
    todayTotal === 0 ? 0 : Math.round((todayCompleted.length / todayTotal) * 100)

  const weekDays = useMemo(
    () => eachDay(startOfWeek(weekCursor), endOfWeek(weekCursor)),
    [weekCursor],
  )
  const monthDays = useMemo(
    () => eachDay(startOfWeek(startOfMonth(monthCursor)), endOfWeek(endOfMonth(monthCursor))),
    [monthCursor],
  )

  const selectedDayTasks = tasksForDate(tasks, selectedDate)
  const searching = search.trim().length > 0

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Tasks</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">{formatLongDate(new Date())}</p>
        </div>
        <Link to="/tasks/new">
          <Button>New task</Button>
        </Link>
      </header>

      <div
        role="tablist"
        aria-label="Task views"
        className="grid grid-cols-3 rounded-2xl bg-[var(--surface-muted)] p-1"
      >
        {(['today', 'week', 'month'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={view === option}
            className={cn(
              'min-h-11 rounded-xl text-sm font-medium capitalize',
              view === option
                ? 'bg-[var(--surface)] text-[var(--text)] shadow-[var(--shadow)]'
                : 'text-[var(--muted)]',
            )}
            onClick={() => changeView(option)}
          >
            {option}
          </button>
        ))}
      </div>

      <label className="sr-only" htmlFor="task-search">
        Search tasks
      </label>
      <input
        id="task-search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search tasks"
        className={fieldControlClassName}
      />

      {tasksState.loading ? <LoadingState label="Loading tasks" /> : null}
      {tasksState.error ? (
        <p className="text-sm text-[var(--danger)]">{tasksState.error}</p>
      ) : null}

      {searching ? (
        <TaskGroup
          title="Search results"
          tasks={tasks}
          empty="No matching tasks"
          onToggle={toggleTask}
          onStartTimer={startTimer}
        />
      ) : null}

      {!searching && view === 'today' ? (
        <>
          <section>
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">Today&apos;s progress</h2>
              <p className="text-sm font-medium text-[var(--accent)]">
                {todayCompleted.length} of {todayTotal} completed
              </p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div
                className="h-full rounded-full bg-[var(--accent)]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </section>

          {overdue.length > 0 ? (
            <TaskGroup
              title="Overdue"
              tasks={overdue}
              overdue
              onToggle={toggleTask}
              onStartTimer={startTimer}
            />
          ) : null}

          <TaskGroup
            title="Today's tasks"
            tasks={todayPending}
            emptyTitle={tasks.length === 0 ? 'No tasks yet' : 'Nothing left for today'}
            emptyDescription={
              tasks.length === 0
                ? 'Create a task to start planning from local storage.'
                : 'You are clear for today. Future work stays in Week and Month.'
            }
            onToggle={toggleTask}
            onStartTimer={startTimer}
          />

          {todayCompleted.length > 0 ? (
            <section>
              <button
                type="button"
                className="flex min-h-11 w-full items-center justify-between text-sm font-semibold"
                aria-expanded={completedOpen}
                onClick={() => setCompletedOpen((open) => !open)}
              >
                Completed
                <span className="text-[var(--muted)]">{todayCompleted.length}</span>
              </button>
              {completedOpen ? (
                <div className="mt-2 space-y-2">
                  {todayCompleted.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onToggle={(completed) => {
                        void toggleTask(task.id, completed)
                      }}
                    />
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}
        </>
      ) : null}

      {!searching && view === 'week' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              aria-label="Previous week"
              onClick={() => setWeekCursor(addDays(weekCursor, -7))}
            >
              Previous
            </Button>
            <p className="text-sm font-medium">
              {toLocalDateString(startOfWeek(weekCursor))} –{' '}
              {toLocalDateString(endOfWeek(weekCursor))}
            </p>
            <Button
              variant="secondary"
              aria-label="Next week"
              onClick={() => setWeekCursor(addDays(weekCursor, 7))}
            >
              Next
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map((day) => {
              const date = toLocalDateString(day)
              const count = tasksForDate(tasks, date).length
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
                  onClick={() => setSelectedDate(date)}
                >
                  <span>{day.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                  <span className="text-sm">{day.getDate()}</span>
                  <span className="text-[var(--muted)]">{count}</span>
                </button>
              )
            })}
          </div>
          <TaskGroup
            title={formatLongDate(parseLocalDate(selectedDate))}
            tasks={selectedDayTasks}
            empty="No tasks for this day"
            onToggle={toggleTask}
            onStartTimer={startTimer}
          />
        </section>
      ) : null}

      {!searching && view === 'month' ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              aria-label="Previous month"
              onClick={() => setMonthCursor(addMonths(monthCursor, -1))}
            >
              Previous
            </Button>
            <p className="text-sm font-medium">
              {monthCursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </p>
            <Button
              variant="secondary"
              aria-label="Next month"
              onClick={() => setMonthCursor(addMonths(monthCursor, 1))}
            >
              Next
            </Button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--muted)]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((day) => {
              const date = toLocalDateString(day)
              const dayTasks = tasksForDate(tasks, date)
              const inMonth = day.getMonth() === monthCursor.getMonth()
              const hasPending = dayTasks.some((task) => task.status === 'pending')
              const hasCompleted = dayTasks.some((task) => task.status === 'completed')
              return (
                <button
                  key={date}
                  type="button"
                  className={cn(
                    'flex min-h-14 flex-col items-center rounded-xl border px-1 py-1 text-xs',
                    date === selectedDate
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-transparent',
                    inMonth ? 'text-[var(--text)]' : 'text-[var(--muted)]',
                    date === today ? 'font-semibold' : '',
                  )}
                  onClick={() => setSelectedDate(date)}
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
          <TaskGroup
            title={formatLongDate(parseLocalDate(selectedDate))}
            tasks={selectedDayTasks}
            empty="No tasks for this day"
            onToggle={toggleTask}
            onStartTimer={startTimer}
          />
        </section>
      ) : null}

      {pendingTimerTaskId ? (
        <ConfirmDialog
          open
          title="Stop the current timer?"
          description="Another task already has an active timer. Stop and save it before starting this one."
          confirmLabel="Stop and start"
          onCancel={() => setPendingTimerTaskId(null)}
          onConfirm={() => {
            void services.timer
              .stop()
              .then(() => services.timer.start(pendingTimerTaskId))
              .then(() => {
                setPendingTimerTaskId(null)
                bumpDataRevision()
              })
          }}
        />
      ) : null}
    </div>
  )
}

function TaskGroup({
  title,
  tasks,
  empty,
  emptyTitle,
  emptyDescription,
  overdue,
  onToggle,
  onStartTimer,
}: {
  title: string
  tasks: Task[]
  empty?: string
  emptyTitle?: string
  emptyDescription?: string
  overdue?: boolean
  onToggle: (id: string, completed: boolean) => Promise<void>
  onStartTimer: (id: string) => Promise<void>
}) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {tasks.length === 0 ? (
        emptyTitle ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription ?? empty ?? ''}
            action={
              emptyTitle === 'No tasks yet' ? (
                <Link to="/tasks/new">
                  <Button>Create task</Button>
                </Link>
              ) : undefined
            }
          />
        ) : (
          <p className="text-sm text-[var(--muted)]">{empty}</p>
        )
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              overdue={overdue}
              onToggle={(completed) => {
                void onToggle(task.id, completed)
              }}
              onStartTimer={() => {
                void onStartTimer(task.id)
              }}
            />
          ))}
        </div>
      )}
    </section>
  )
}
