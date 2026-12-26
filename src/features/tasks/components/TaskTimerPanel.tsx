import { useEffect, useState } from 'react'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { fieldControlClassName } from '@/components/ui/Field'
import type { Task } from '@/domain/entities/task'
import type { TimerSession } from '@/domain/entities/timer-session'
import { elapsedDurationMs, formatClock, minutesFromMs } from '@/domain/services/timer'
import { ConflictError, getErrorMessage } from '@/shared/errors/AppError'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'

interface TaskTimerPanelProps {
  task: Task
  sessions: TimerSession[]
}

export function TaskTimerPanel({ task, sessions }: TaskTimerPanelProps) {
  const services = useServices()
  const pushToast = useToastStore((state) => state.push)
  const [active, setActive] = useState<TimerSession | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [manualMinutes, setManualMinutes] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [switchOpen, setSwitchOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    services.timer.getActive().then((view) => {
      if (!cancelled) setActive(view?.session ?? null)
    }).catch(() => {
      if (!cancelled) setActive(null)
    })
    return () => {
      cancelled = true
    }
  }, [services, task.id, sessions])

  useEffect(() => {
    if (active?.status !== 'running') return
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [active?.status])

  const isThisTask = active?.taskId === task.id
  const elapsed = active && isThisTask ? elapsedDurationMs(active, nowMs) : 0

  async function refresh() {
    const view = await services.timer.getActive()
    setActive(view?.session ?? null)
    bumpDataRevision()
  }

  async function startTimer() {
    try {
      const current = await services.timer.getActive()
      if (current && current.session.taskId !== task.id) {
        setSwitchOpen(true)
        return
      }
      await services.timer.start(task.id)
      await refresh()
    } catch (error) {
      if (error instanceof ConflictError) {
        setSwitchOpen(true)
        return
      }
      pushToast({ title: 'Could not start timer', description: getErrorMessage(error), tone: 'error' })
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-[var(--muted)]">Focus timer</p>
        <p className="mt-1 font-mono text-3xl font-semibold" aria-live="polite">
          {isThisTask ? formatClock(elapsed) : '00:00:00'}
        </p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {isThisTask ? (active?.status === 'paused' ? 'Paused' : 'Running') : 'Idle'}
          {task.title ? ` · ${task.title}` : ''}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {!isThisTask ? (
          <Button onClick={() => void startTimer()}>Start timer</Button>
        ) : null}
        {isThisTask && active?.status === 'running' ? (
          <Button
            variant="secondary"
            onClick={() => {
              void services.timer.pause().then(refresh)
            }}
          >
            Pause
          </Button>
        ) : null}
        {isThisTask && active?.status === 'paused' ? (
          <Button
            onClick={() => {
              void services.timer.resume().then(refresh)
            }}
          >
            Resume
          </Button>
        ) : null}
        {isThisTask ? (
          <Button
            variant="secondary"
            onClick={() => {
              void services.timer
                .stop()
                .then(refresh)
                .catch((error: unknown) => {
                  pushToast({
                    title: 'Could not stop timer',
                    description: getErrorMessage(error),
                    tone: 'error',
                  })
                })
            }}
          >
            Stop
          </Button>
        ) : null}
        {isThisTask ? (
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
          description="Tracked time for the current session will be discarded."
          confirmLabel="Reset"
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            void services.timer
              .reset()
              .then(() => {
                setResetOpen(false)
                setActive(null)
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
      {switchOpen ? (
        <ConfirmDialog
          open
          title="Stop the current timer?"
          description="Another task already has an active timer. Stop and save it before starting this one."
          confirmLabel="Stop and start"
          onCancel={() => setSwitchOpen(false)}
          onConfirm={() => {
            void services.timer
              .stop()
              .then(() => services.timer.start(task.id))
              .then(() => {
                setSwitchOpen(false)
                return refresh()
              })
          }}
        />
      ) : null}
    </div>
  )
}
