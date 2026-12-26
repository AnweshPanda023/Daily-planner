import type { TimerSession } from '@/domain/entities/timer-session'
import { ValidationError } from '@/shared/errors/AppError'

export function isActiveTimer(session: TimerSession): boolean {
  return (
    session.deletedAt === undefined &&
    (session.status === 'running' || session.status === 'paused')
  )
}

export function elapsedDurationMs(session: TimerSession, nowMs: number): number {
  const accumulated = Math.max(0, session.accumulatedDurationMs)
  if (session.status !== 'running') {
    return accumulated
  }

  const resumedAt = session.lastResumedAt ?? session.startedAt
  const delta = nowMs - resumedAt
  return accumulated + Math.max(0, delta)
}

export function assertValidDuration(durationMs: number): number {
  if (!Number.isFinite(durationMs) || durationMs < 0) {
    throw new ValidationError('Duration cannot be negative.')
  }
  return Math.round(durationMs)
}

export function minutesFromMs(durationMs: number): number {
  const safe = Math.max(0, durationMs)
  if (safe === 0) return 0
  return Math.max(1, Math.round(safe / 60_000))
}

export function formatClock(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

export function sumCompletedDurationMs(sessions: TimerSession[]): number {
  return sessions
    .filter((session) => session.deletedAt === undefined && session.status === 'completed')
    .reduce((total, session) => total + Math.max(0, session.accumulatedDurationMs), 0)
}
