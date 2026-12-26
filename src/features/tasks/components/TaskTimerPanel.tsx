import { useEffect, useState } from 'react'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { fieldControlClassName } from '@/components/ui/Field'
import type { TaskTimerClock } from '@/application/timer/timer-service'
import type { Task } from '@/domain/entities/task'
import type { TimerSession } from '@/domain/entities/timer-session'
import { elapsedDurationMs, formatClock, minutesFromMs } from '@/domain/services/timer'
import { getErrorMessage } from '@/shared/errors/AppError'
import { bumpDataRevision, useDataRevisionStore } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'

interface TaskTimerPanelProps {
  task: Task
  sessions: TimerSession[]
}

export function TaskTimerPanel({ task, sessions }: TaskTimerPanelProps) {
  const services = useServices()
  const revision = useDataRevisionStore((state) => state.revision)
  const pushToast = useToastStore((state) => state.push)
  const [clock, setClock] = useState<TaskTimerClock>({ elapsedMs: 0, status: 'idle' })
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [manualMinutes, setManualMinutes] = useState('')
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    services.timer
      .getTaskClock(task.id)
      .then((next) => {
        if (!cancelled) {
          setClock(next)
          setNowMs(Date.now())
        }
      })
      .catch(() => {
        if (!cancelled) setClock({ elapsedMs: 0, status: 'idle' })
      })
    return () => {
      cancelled = true
    }
  }, [services, task.id, sessions, revision])

  useEffect(() => {
    if (clock.status !== 'running') return
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [clock.status])

  const elapsed = clock.session ? elapsedDurationMs(clock.session, nowMs) : clock.elapsedMs
  const canReset = clock.status !== 'idle' || elapsed > 0

  async function refresh() {
    const next = await services.timer.getTaskClock(task.id)
    setClock(next)
    setNowMs(Date.now())
    bumpDataRevision()
  }

  async function runAction(action: () => Promise<unknown>, errorTitle: string) {
    try {
      await action()
      await refresh()
    } catch (error) {
      pushToast({
        title: errorTitle,
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-[var(--muted)]">Focus timer</p>
        <p className="mt-1 font-mono text-3xl font-semibold" aria-live="polite">
          {formatClock(elapsed)}
        </p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {clock.status === 'paused' ? 'Paused' : clock.status === 'running' ? 'Running' : 'Idle'}
          {task.title ? ` · ${task.title}` : ''}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {clock.status === 'idle' ? (
          <Button
            onClick={() =>
              void runAction(() => services.timer.start(task.id), 'Could not start timer')
            }
          >
            Start timer
          </Button>
        ) : null}
        {clock.status === 'running' ? (
          <Button
            variant="secondary"
            onClick={() => {
              void runAction(() => services.timer.pause(), 'Could not pause timer')
            }}
          >
            Pause
          </Button>
        ) : null}
        {clock.status === 'paused' ? (
          <Button
            onClick={() => {
              void runAction(() => services.timer.start(task.id), 'Could not resume timer')
            }}
          >
            Resume
          </Button>
        ) : null}
        {clock.status === 'running' ? (
          <Button
            variant="secondary"
            onClick={() => {
              void runAction(() => services.timer.stop(), 'Could not stop timer')
            }}
          >
            Stop
          </Button>
        ) : null}
        {canReset ? (
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            Reset
          </Button>
        ) : null}
      </div>
      <p className="text-sm text-[var(--muted)]">
        Estimated {task.estimatedMinutes ?? 0} min · Actual {task.actualMinutes ?? 0} min
      </p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const minutes = Number(manualMinutes)
          void services.timer
            .addManualEntry({ taskId: task.id, durationMinutes: minutes })
            .then(() => {
              setManualMinutes('')
              bumpDataRevision()
              pushToast({ title: 'Manual time saved', tone: 'success' })
            })
            .catch((error: unknown) => {
              pushToast({
                title: 'Could not save manual time',
                description: getErrorMessage(error),
                tone: 'error',
              })
            })
        }}
      >
        <label className="sr-only" htmlFor="manual-minutes">
          Manual minutes
        </label>
        <input
          id="manual-minutes"
          type="number"
          min={1}
          value={manualMinutes}
          onChange={(event) => setManualMinutes(event.target.value)}
          placeholder="Manual minutes"
          className={`${fieldControlClassName} max-w-40`}
        />
        <Button type="submit" variant="secondary">
          Add time
        </Button>
      </form>
      <div>
        <h3 className="text-sm font-semibold">Work sessions</h3>
        {sessions.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">No saved sessions yet.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {sessions.map((session) => (
              <li key={session.id} className="flex justify-between text-sm">
                <span>
                  {session.source === 'manual' ? 'Manual' : 'Timer'} ·{' '}
                  {new Date(session.startedAt).toLocaleString()}
                  {session.status === 'paused' ? ' · paused' : ''}
                  {session.status === 'running' ? ' · running' : ''}
                </span>
                <span>{minutesFromMs(session.accumulatedDurationMs)} min</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {resetOpen ? (
        <ConfirmDialog
          open
          title="Reset timer?"
          description="This clears today’s saved stopwatch time for this task. Other tasks and previous days keep their time."
          confirmLabel="Reset"
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            void services.timer
              .reset(task.id)
              .then(() => {
                setResetOpen(false)
                setClock({ elapsedMs: 0, status: 'idle' })
                setNowMs(Date.now())
                return refresh()
              })
              .catch((error: unknown) => {
                pushToast({
                  title: 'Could not reset timer',
                  description: getErrorMessage(error),
                  tone: 'error',
                })
              })
          }}
        />
      ) : null}
    </div>
  )
}
