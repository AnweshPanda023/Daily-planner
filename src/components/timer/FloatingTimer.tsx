import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useServices } from '@/app/use-services'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import type { ActiveTimerView } from '@/application/timer/timer-service'
import type { TimerSession } from '@/domain/entities/timer-session'
import { elapsedDurationMs, formatClock, minutesFromMs } from '@/domain/services/timer'
import { getErrorMessage } from '@/shared/errors/AppError'
import {
  bumpDataRevision,
  useDataRevisionStore,
} from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'
import { todayLocalDate } from '@/shared/utils/today'

interface Overview {
  todayFocusMs: number
  recent: Array<TimerSession & { taskTitle: string }>
}

type TimerMode = 'compact' | 'expanded' | 'fullscreen'

export function FloatingTimer() {
  const services = useServices()
  const revision = useDataRevisionStore((state) => state.revision)
  const pushToast = useToastStore((state) => state.push)
  const [view, setView] = useState<ActiveTimerView | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [mode, setMode] = useState<TimerMode>('compact')
  const [overview, setOverview] = useState<Overview | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const location = useLocation()
  const previousPath = useRef(location.pathname)

  useEffect(() => {
    if (previousPath.current === location.pathname) return
    previousPath.current = location.pathname
    setMode('compact')
    setResetOpen(false)
  }, [location.pathname])

  useEffect(() => {
    let cancelled = false
    services.timer
      .getActive()
      .then((active) => {
        if (!cancelled) {
          setView(active ?? null)
          setNowMs(Date.now())
          if (!active) setMode('compact')
        }
      })
      .catch(() => {
        if (!cancelled) setView(null)
      })
    return () => {
      cancelled = true
    }
  }, [services, revision])

  useEffect(() => {
    if (view?.session.status !== 'running') return
    const id = window.setInterval(() => setNowMs(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [view?.session.id, view?.session.status])

  useEffect(() => {
    if (mode === 'compact') return
    let cancelled = false
    services.timer
      .getOverview(todayLocalDate())
      .then((data) => {
        if (!cancelled) setOverview(data)
      })
      .catch(() => {
        if (!cancelled) setOverview(null)
      })
    return () => {
      cancelled = true
    }
  }, [mode, services, revision])

  useEffect(() => {
    if (mode !== 'fullscreen') return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMode('compact')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode])

  if (!view) return null

  const elapsed = elapsedDurationMs(view.session, nowMs)
  const currentTaskId = view.session.taskId
  const running = view.session.status === 'running'
  const startedAt = new Date(view.session.startedAt).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
  const todayMinutes = overview ? minutesFromMs(overview.todayFocusMs) : undefined

  async function refreshActive() {
    const active = await services.timer.getActive()
    setView(active ?? null)
    setNowMs(Date.now())
    if (!active) setMode('compact')
    bumpDataRevision()
  }

  async function runAction(action: () => Promise<unknown>, errorTitle: string) {
    try {
      await action()
      await refreshActive()
    } catch (error) {
      pushToast({
        title: errorTitle,
        description: getErrorMessage(error),
        tone: 'error',
      })
    }
  }

  async function togglePause() {
    await runAction(
      () => (running ? services.timer.pause() : services.timer.resume(currentTaskId)),
      running ? 'Could not pause timer' : 'Could not resume timer',
    )
  }

  async function stopAndSave() {
    await runAction(() => services.timer.stop(), 'Could not stop timer')
  }

  async function resetTimer() {
    await runAction(() => services.timer.reset(currentTaskId), 'Could not reset timer')
    setResetOpen(false)
  }

  const details = (
    <TimerDetails
      taskId={view.session.taskId}
      taskTitle={view.taskTitle}
      elapsed={elapsed}
      startedAt={startedAt}
      todayMinutes={todayMinutes}
      overview={overview}
    />
  )

  const controls = (
    <TimerControls
      running={running}
      onPause={() => {
        void togglePause()
      }}
      onStop={() => {
        void stopAndSave()
      }}
      onReset={() => setResetOpen(true)}
    />
  )

  return (
    <>
      {mode === 'fullscreen' ? (
        <div
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[var(--bg)]/95 px-4 py-6 backdrop-blur-md sm:px-8"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen timer"
        >
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[var(--muted)]">
              Focus session
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm"
                aria-label="Zoom out timer"
                onClick={() => setMode('expanded')}
              >
                Zoom out
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm"
                aria-label="Minimize timer"
                onClick={() => setMode('compact')}
              >
                Minimize
              </button>
            </div>
          </div>
          <aside
            aria-label="Active timer"
            className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center text-center"
          >
            <p className="max-w-xl truncate text-lg text-[var(--muted)]">{view.taskTitle}</p>
            <p className="mt-4 font-mono text-[clamp(3.5rem,14vw,7.5rem)] font-semibold tracking-tight">
              {formatClock(elapsed)}
            </p>
            <StatusChip running={running} />
            <div className="mt-8">{controls}</div>
            <div className="mt-10 w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left shadow-[var(--shadow)]">
              {details}
            </div>
          </aside>
        </div>
      ) : (
        <aside
          aria-label="Active timer"
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[45] lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[24rem]"
        >
          <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
            <div className="flex items-center gap-2 px-3 py-2.5">
              <button
                type="button"
                className="min-h-11 min-w-0 flex-1 text-left"
                aria-expanded={mode === 'expanded'}
                onClick={() => setMode((current) => (current === 'expanded' ? 'compact' : 'expanded'))}
              >
                <p className="truncate text-sm font-medium">{view.taskTitle}</p>
                <p className="flex items-center gap-2 font-mono text-lg font-semibold tracking-tight">
                  {formatClock(elapsed)}
                  <StatusChip running={running} compact />
                </p>
              </button>
              {mode === 'expanded' ? (
                <IconButton label="Open timer full screen" onClick={() => setMode('fullscreen')}>
                  ⛶
                </IconButton>
              ) : null}
              <button
                type="button"
                className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-[var(--border)] px-3 text-sm"
                aria-label={running ? 'Pause timer' : 'Resume timer'}
                onClick={() => {
                  void togglePause()
                }}
              >
                {running ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--accent)] px-3 text-sm font-medium text-white dark:text-[#042f2e]"
                aria-label="Stop timer"
                onClick={() => {
                  void stopAndSave()
                }}
              >
                Stop
              </button>
            </div>
            {mode === 'expanded' ? (
              <div className="max-h-[min(48vh,24rem)] space-y-4 overflow-y-auto border-t border-[var(--border)] px-4 py-4 text-sm lg:max-h-[min(60vh,28rem)]">
                <button
                  type="button"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[var(--border)] text-sm"
                  onClick={() => setMode('fullscreen')}
                >
                  Full screen
                </button>
                <div className="rounded-2xl bg-[var(--surface-muted)] px-4 py-4 text-center">
                  <p className="font-mono text-4xl font-semibold tracking-tight">
                    {formatClock(elapsed)}
                  </p>
                  <div className="mt-2 flex justify-center">
                    <StatusChip running={running} />
                  </div>
                </div>
                {details}
                {controls}
              </div>
            ) : null}
          </div>
        </aside>
      )}
      {resetOpen ? (
        <ConfirmDialog
          open
          title="Reset timer?"
          description="This clears today’s saved stopwatch time for this task. Other tasks and previous days keep their time."
          confirmLabel="Reset"
          onCancel={() => setResetOpen(false)}
          onConfirm={() => {
            void resetTimer()
          }}
        />
      ) : null}
    </>
  )
}

function StatusChip({ running, compact = false }: { running: boolean; compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] font-medium text-[var(--accent)] ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-sm'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full bg-[var(--accent)] ${running ? 'animate-pulse' : ''}`}
        aria-hidden="true"
      />
      {running ? 'Running' : 'Paused'}
    </span>
  )
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: string
}) {
  return (
    <button
      type="button"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-base"
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function TimerControls({
  running,
  onPause,
  onStop,
  onReset,
}: {
  running: boolean
  onPause: () => void
  onStop: () => void
  onReset: () => void
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-xl bg-[var(--surface-muted)] px-4"
        onClick={onPause}
      >
        {running ? 'Pause' : 'Resume'}
      </button>
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-4 text-white dark:text-[#042f2e]"
        onClick={onStop}
      >
        Stop
      </button>
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] px-4 text-[var(--danger)]"
        onClick={onReset}
      >
        Reset
      </button>
    </div>
  )
}

function TimerDetails({
  taskId,
  taskTitle,
  elapsed,
  startedAt,
  todayMinutes,
  overview,
}: {
  taskId: string
  taskTitle: string
  elapsed: number
  startedAt: string
  todayMinutes?: number
  overview: Overview | null
}) {
  return (
    <div className="space-y-3">
      <p>
        <span className="text-[var(--muted)]">Current task · </span>
        <Link to={`/tasks/${taskId}`} className="font-medium hover:underline">
          {taskTitle}
        </Link>
      </p>
      <p>
        Elapsed focus time: <span className="font-mono">{formatClock(elapsed)}</span>
      </p>
      <p>Session start time: {startedAt}</p>
      <p>
        Today&apos;s total focus time:{' '}
        {todayMinutes === undefined ? '—' : `${todayMinutes} min`}
      </p>
      <div>
        <p className="font-medium">Recent work sessions</p>
        {overview?.recent.length ? (
          <ul className="mt-2 space-y-1 text-[var(--muted)]">
            {overview.recent.map((session) => (
              <li key={session.id} className="flex justify-between gap-3">
                <span className="truncate">{session.taskTitle}</span>
                <span>{minutesFromMs(session.accumulatedDurationMs)} min</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[var(--muted)]">No saved sessions yet.</p>
        )}
      </div>
    </div>
  )
}
