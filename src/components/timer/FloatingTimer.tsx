import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import type { ActiveTimerView } from '@/application/timer/timer-service'
import type { TimerSession } from '@/domain/entities/timer-session'
import { elapsedDurationMs, formatClock, minutesFromMs } from '@/domain/services/timer'
import {
  bumpDataRevision,
  useDataRevisionStore,
} from '@/shared/stores/dataRevisionStore'
import { todayLocalDate } from '@/shared/utils/today'

interface Overview {
  todayFocusMs: number
  recent: Array<TimerSession & { taskTitle: string }>
}

export function FloatingTimer() {
  const services = useServices()
  const revision = useDataRevisionStore((state) => state.revision)
  const [view, setView] = useState<ActiveTimerView | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [expanded, setExpanded] = useState(false)
  const [overview, setOverview] = useState<Overview | null>(null)

  useEffect(() => {
    let cancelled = false
    services.timer
      .getActive()
      .then((active) => {
        if (!cancelled) setView(active ?? null)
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
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [view?.session.status])

  useEffect(() => {
    if (!expanded) return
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
  }, [expanded, services, revision])

  if (!view) return null

  const elapsed = elapsedDurationMs(view.session, nowMs)
  const running = view.session.status === 'running'
  const startedAt = new Date(view.session.startedAt).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })

  async function togglePause() {
    if (running) await services.timer.pause()
    else await services.timer.resume()
    bumpDataRevision()
  }

  async function stopAndSave() {
    await services.timer.stop()
    setExpanded(false)
    bumpDataRevision()
  }

  return (
    <aside
      aria-label="Active timer"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:w-[22rem]"
    >
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]">
        <div className="flex items-center gap-3 px-3 py-2">
          <button
            type="button"
            className="min-h-11 min-w-0 flex-1 text-left"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
          >
            <p className="truncate text-sm font-medium">{view.taskTitle}</p>
            <p className="font-mono text-lg font-semibold tracking-tight">
              {formatClock(elapsed)}
              <span className="ml-2 align-middle text-xs font-medium text-[var(--muted)]">
                {running ? 'Running' : 'Paused'}
              </span>
            </p>
          </button>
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
            aria-label="Stop and save"
            onClick={() => {
              void stopAndSave()
            }}
          >
            Stop
          </button>
        </div>
        {expanded ? (
          <div className="max-h-[min(60vh,28rem)] space-y-3 overflow-y-auto border-t border-[var(--border)] px-4 py-3 text-sm">
            <p>
              <span className="text-[var(--muted)]">Current task · </span>
              <Link to={`/tasks/${view.session.taskId}`} className="font-medium hover:underline">
                {view.taskTitle}
              </Link>
            </p>
            <p>
              Elapsed focus time: <span className="font-mono">{formatClock(elapsed)}</span>
            </p>
            <p>Session start time: {startedAt}</p>
            <p>
              Today&apos;s total focus time:{' '}
              {overview ? `${minutesFromMs(overview.todayFocusMs + (running || view.session.status === 'paused' ? elapsed : 0))} min` : '—'}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--surface-muted)] px-4"
                onClick={() => {
                  void togglePause()
                }}
              >
                {running ? 'Pause' : 'Resume'}
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-4 text-white dark:text-[#042f2e]"
                onClick={() => {
                  void stopAndSave()
                }}
              >
                Stop and save
              </button>
            </div>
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
        ) : null}
      </div>
    </aside>
  )
}
