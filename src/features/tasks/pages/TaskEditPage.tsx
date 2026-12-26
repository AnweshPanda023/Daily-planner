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

  const taskState = useAsyncData(async () => {
    if (!id) throw new Error('Task id is missing.')
    const [task, subtasks, categories] = await Promise.all([
      services.tasks.getById(id),
      services.tasks.listSubtasks(id),
      services.categories.list(),
    ])
    return { task, subtasks, categories }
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

  const { task, subtasks, categories } = taskState.data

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
      <Card>
        <TaskForm
          categories={categories}
          initialTask={task}
          submitLabel="Save task"
          onSubmit={async (values) => {
            await services.tasks.update(task.id, values)
            bumpDataRevision()
            pushToast({ title: 'Task updated', tone: 'success' })
          }}
        />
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
          title="Delete task?"
          description="The task and its subtasks will be removed from your lists."
          confirmLabel="Delete"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            void services.tasks.remove(task.id).then(() => {
              bumpDataRevision()
              pushToast({ title: 'Task deleted', tone: 'success' })
              navigate('/tasks')
            })
          }}
        />
      ) : null}
    </div>
  )
}
