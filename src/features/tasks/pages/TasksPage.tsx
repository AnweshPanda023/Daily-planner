import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { fieldControlClassName } from '@/components/ui/Field'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import type { TaskPriority } from '@/domain/value-objects/priority'
import type { TaskStatus } from '@/domain/value-objects/task-status'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'
import { formatShortDate, localDateFromIso } from '@/shared/utils/date'
import { todayLocalDate } from '@/shared/utils/today'

export function TasksPage() {
  const services = useServices()
  const pushToast = useToastStore((state) => state.push)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<TaskStatus | 'all'>('all')
  const [priority, setPriority] = useState<TaskPriority | 'all'>('all')
  const [categoryId, setCategoryId] = useState('all')
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority'>('dueDate')

  const query = useMemo(
    () => ({ search, status, priority, categoryId, sortBy }),
    [search, status, priority, categoryId, sortBy],
  )

  const tasksState = useAsyncData(
    () => services.tasks.list(query),
    [services, query],
  )
  const categoriesState = useAsyncData(() => services.categories.list(), [services])

  async function toggleTask(id: string, completed: boolean) {
    await services.tasks.setCompleted(id, completed)
    bumpDataRevision()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description="Capture, schedule, and complete work stored on this device."
        actions={
          <Link to="/tasks/new">
            <Button>New task</Button>
          </Link>
        }
      />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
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
        <select
          aria-label="Filter by status"
          className={fieldControlClassName}
          value={status}
          onChange={(event) => setStatus(event.target.value as TaskStatus | 'all')}
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
        <select
          aria-label="Filter by priority"
          className={fieldControlClassName}
          value={priority}
          onChange={(event) =>
            setPriority(event.target.value as TaskPriority | 'all')
          }
        >
          <option value="all">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          aria-label="Filter by category"
          className={fieldControlClassName}
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="all">All categories</option>
          {(categoriesState.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort tasks"
          className={fieldControlClassName}
          value={sortBy}
          onChange={(event) =>
            setSortBy(event.target.value as 'dueDate' | 'priority')
          }
        >
          <option value="dueDate">Sort by due date</option>
          <option value="priority">Sort by priority</option>
        </select>
      </div>
      {tasksState.loading ? <LoadingState label="Loading tasks" /> : null}
      {tasksState.error ? (
        <p className="text-sm text-[var(--danger)]">{tasksState.error}</p>
      ) : null}
      {!tasksState.loading && (tasksState.data?.length ?? 0) === 0 ? (
        <EmptyState
          title={
            search || status !== 'all' || priority !== 'all' || categoryId !== 'all'
              ? 'No matching tasks'
              : 'No tasks yet'
          }
          description={
            search || status !== 'all' || priority !== 'all' || categoryId !== 'all'
              ? 'Try a different search or filter.'
              : 'Create a task to start planning from local storage.'
          }
          action={
            <Link to="/tasks/new">
              <Button>Create task</Button>
            </Link>
          }
        />
      ) : null}
      <ul className="space-y-3">
        {(tasksState.data ?? []).map((task) => {
          const overdue =
            task.status === 'pending' &&
            task.dueDate !== undefined &&
            localDateFromIso(task.dueDate) < todayLocalDate()
          return (
            <li
              key={task.id}
              className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <label className="flex min-h-11 min-w-11 items-center justify-center">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={task.status === 'completed'}
                  aria-label={`Mark ${task.title} ${task.status === 'completed' ? 'incomplete' : 'complete'}`}
                  onChange={(event) => {
                    void toggleTask(task.id, event.target.checked).catch(() => {
                      pushToast({
                        title: 'Could not update task',
                        tone: 'error',
                      })
                    })
                  }}
                />
              </label>
              <div className="min-w-0 flex-1">
                <Link to={`/tasks/${task.id}`} className="font-medium hover:underline">
                  {task.title}
                </Link>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {task.priority} · {task.status}
                  {task.dueDate ? ` · due ${formatShortDate(localDateFromIso(task.dueDate))}` : ''}
                  {overdue ? ' · overdue' : ''}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
