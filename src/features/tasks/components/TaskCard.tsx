import { Link } from 'react-router'
import type { Task } from '@/domain/entities/task'
import { localDateFromIso } from '@/shared/utils/date'

interface TaskCardProps {
  task: Task
  overdue?: boolean
  onToggle: (completed: boolean) => void
  onStartTimer?: () => void
}

function formatDueTime(dueDate: string | undefined): string | undefined {
  if (!dueDate) return undefined
  const date = new Date(dueDate)
  if (Number.isNaN(date.getTime())) return undefined
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function TaskCard({ task, overdue, onToggle, onStartTimer }: TaskCardProps) {
  const completed = task.status === 'completed'
  const dueTime = formatDueTime(task.dueDate)
  const duration = task.estimatedMinutes
    ? task.estimatedMinutes >= 60 && task.estimatedMinutes % 60 === 0
      ? `${task.estimatedMinutes / 60} hour${task.estimatedMinutes === 60 ? '' : 's'}`
      : `${task.estimatedMinutes} min`
    : undefined

  return (
    <article className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-3 sm:px-4">
      <label className="flex min-h-11 min-w-11 items-center justify-center">
        <input
          type="checkbox"
          className="h-5 w-5 accent-[var(--accent)]"
          checked={completed}
          aria-label={`Mark ${task.title} ${completed ? 'incomplete' : 'complete'}`}
          onChange={(event) => onToggle(event.target.checked)}
        />
      </label>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link
            to={`/tasks/${task.id}`}
            className={`truncate font-medium hover:underline ${completed ? 'text-[var(--muted)] line-through decoration-2' : ''}`}
          >
            {task.title}
          </Link>
          {task.seriesId ? (
            <span
              className="shrink-0 text-[var(--muted)]"
              title="Recurring task"
              aria-label="Recurring task"
            >
              ↻
            </span>
          ) : null}
        </div>
        <p className="mt-1 truncate text-sm text-[var(--muted)]">
          {duration ? `${duration} · ` : ''}
          {task.priority}
          {dueTime ? ` · ${dueTime}` : ''}
          {task.dueDate && !dueTime
            ? ` · due ${localDateFromIso(task.dueDate)}`
            : ''}
          {overdue ? ' · overdue' : ''}
          {task.skippedAt ? ' · skipped' : ''}
        </p>
      </div>
      {!completed && task.skippedAt === undefined && onStartTimer ? (
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-[var(--border)] text-[var(--accent)]"
          aria-label={`Start timer for ${task.title}`}
          onClick={onStartTimer}
        >
          ▶
        </button>
      ) : null}
    </article>
  )
}
