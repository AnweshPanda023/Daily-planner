import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { fieldControlClassName } from '@/components/ui/Field'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { TaskForm } from '@/features/tasks/components/TaskForm'
import { TaskTimerPanel } from '@/features/tasks/components/TaskTimerPanel'
import type { EditScope } from '@/domain/value-objects/recurrence'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'

export function TaskEditPage() {
  const { id } = useParams()
  const services = useServices()
  const navigate = useNavigate()
  const pushToast = useToastStore((state) => state.push)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [subtaskTitle, setSubtaskTitle] = useState('')
  const [editScope, setEditScope] = useState<EditScope>('occurrence')
  const [deleteScope, setDeleteScope] = useState<EditScope>('occurrence')

  const taskState = useAsyncData(async () => {
    if (!id) throw new Error('Task id is missing.')
    const [task, subtasks, categories, sessions] = await Promise.all([
      services.tasks.getById(id),
      services.tasks.listSubtasks(id),
      services.categories.list(),
      services.timer.listByTask(id),
    ])
    const recurrence = task.seriesId
      ? await services.recurrence.getDetails(task.seriesId)
      : undefined
    return { task, subtasks, categories, sessions, recurrence }
  }, [services, id])

  if (taskState.loading && !taskState.data) {
    return <LoadingState label="Loading task" />
  }
  if (taskState.error || !taskState.data) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[var(--danger)]">
          {taskState.error ?? 'Task not found.'}
        </p>
        <Link to="/tasks" className="text-sm text-[var(--accent)]">
          Back to tasks
        </Link>
      </div>
    )
  }

  const { task, subtasks, categories, sessions, recurrence } = taskState.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit task"
        description="Changes are saved to this device."
        actions={
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Delete
          </Button>
        }
      />
      {recurrence ? (
        <Card>
          <h2 className="text-sm font-semibold">Recurring series</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {recurrence.description}
            {task.occurrenceDate ? ` · occurrence ${task.occurrenceDate}` : ''}
            {recurrence.nextOccurrence ? ` · next ${recurrence.nextOccurrence}` : ''}
            {recurrence.paused ? ' · paused' : ''}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {recurrence.paused ? (
              <Button
                variant="secondary"
                onClick={() => {
                  void services.recurrence.resumeSeries(recurrence.series.id).then(() => {
                    bumpDataRevision()
                    pushToast({ title: 'Series resumed', tone: 'success' })
                  })
                }}
              >
                Resume series
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  void services.recurrence.pauseSeries(recurrence.series.id).then(() => {
                    bumpDataRevision()
                    pushToast({ title: 'Series paused', tone: 'success' })
                  })
                }}
              >
                Pause series
              </Button>
            )}
            {task.status !== 'completed' && task.skippedAt === undefined ? (
              <Button
                variant="secondary"
                onClick={() => {
                  void services.recurrence.skipOccurrence(task.id).then(() => {
                    bumpDataRevision()
                    pushToast({ title: 'Occurrence skipped', tone: 'success' })
                  })
                }}
              >
                Skip occurrence
              </Button>
            ) : null}
          </div>
          <label className="mt-4 block text-sm font-medium" htmlFor="edit-scope">
            Save changes to
          </label>
          <select
            id="edit-scope"
            className={`${fieldControlClassName} mt-1`}
            value={editScope}
            onChange={(event) => setEditScope(event.target.value as EditScope)}
          >
            <option value="occurrence">This occurrence only</option>
            <option value="future">This and future occurrences</option>
            <option value="series">Entire series</option>
          </select>
        </Card>
      ) : null}
      <Card>
        <TaskForm
          categories={categories}
          initialTask={task}
          initialRecurrence={recurrence?.series.recurrence}
          submitLabel="Save task"
          onCancel={() => navigate('/tasks')}
          onSubmit={async (values) => {
            if (task.seriesId) {
              await services.recurrence.updateOccurrence(task.id, values, editScope)
            } else {
              await services.tasks.update(task.id, values)
            }
            bumpDataRevision()
            pushToast({ title: 'Task updated', tone: 'success' })
          }}
        />
      </Card>
      <Card>
        <TaskTimerPanel task={task} sessions={sessions} />
      </Card>
      <Card>
        <h2 className="text-sm font-semibold">Subtasks</h2>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void services.tasks
              .addSubtask(task.id, subtaskTitle)
              .then(() => {
                setSubtaskTitle('')
                bumpDataRevision()
              })
              .catch(() => {
                pushToast({ title: 'Could not add subtask', tone: 'error' })
              })
          }}
        >
          <label className="sr-only" htmlFor="subtask-title">
            Subtask title
          </label>
          <input
            id="subtask-title"
            value={subtaskTitle}
            onChange={(event) => setSubtaskTitle(event.target.value)}
            className={fieldControlClassName}
            placeholder="Add a subtask"
          />
          <Button type="submit">Add</Button>
        </form>
        <ul className="mt-4 space-y-2">
          {subtasks.map((subtask) => (
            <li key={subtask.id} className="flex items-center gap-3">
              <label className="flex min-h-11 min-w-11 items-center justify-center">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={subtask.completed}
                  aria-label={`Toggle ${subtask.title}`}
                  onChange={(event) => {
                    void services.tasks
                      .setSubtaskCompleted(subtask.id, event.target.checked)
                      .then(() => bumpDataRevision())
                  }}
                />
              </label>
              <span className={subtask.completed ? 'line-through' : ''}>
                {subtask.title}
              </span>
              <Button
                variant="ghost"
                onClick={() => {
                  void services.tasks.removeSubtask(subtask.id).then(() => {
                    bumpDataRevision()
                  })
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      {confirmOpen ? (
        <ConfirmDialog
          open
          title={task.seriesId ? 'Delete recurring task?' : 'Delete task?'}
          description={
            task.seriesId
              ? 'Choose whether to delete this occurrence, this and future occurrences, or the remaining series. Completed history stays intact.'
              : 'The task and its subtasks will be removed from your lists.'
          }
          confirmLabel="Delete"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            const action = task.seriesId
              ? services.recurrence.deleteOccurrence(task.id, deleteScope)
              : services.tasks.remove(task.id)
            void action.then(() => {
              bumpDataRevision()
              pushToast({ title: 'Task deleted', tone: 'success' })
              navigate('/tasks')
            })
          }}
        >
          {task.seriesId ? (
            <div className="mt-4">
              <label className="block text-sm font-medium" htmlFor="delete-scope">
                Delete scope
              </label>
              <select
                id="delete-scope"
                className={`${fieldControlClassName} mt-1`}
                value={deleteScope}
                onChange={(event) => setDeleteScope(event.target.value as EditScope)}
              >
                <option value="occurrence">This occurrence only</option>
                <option value="future">This and future occurrences</option>
                <option value="series">Entire series</option>
              </select>
            </div>
          ) : null}
        </ConfirmDialog>
      ) : null}
    </div>
  )
}
