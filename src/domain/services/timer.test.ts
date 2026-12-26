import { describe, expect, it } from 'vitest'
import type { TimerSession } from '@/domain/entities/timer-session'
import {
  assertValidDuration,
  elapsedDurationMs,
  formatClock,
  isTimerSessionOnDate,
  sumTrackedDurationMs,
} from '@/domain/services/timer'

function session(overrides: Partial<TimerSession>): TimerSession {
  return {
    id: 'session-1',
    taskId: 'task-1',
    source: 'timer',
    status: 'running',
    startedAt: 1_000,
    lastResumedAt: 1_000,
    accumulatedDurationMs: 0,
    createdAt: 1_000,
    updatedAt: 1_000,
    syncStatus: 'local',
    ...overrides,
  }
}

describe('timer calculations', () => {
  it('uses timestamps for a running timer', () => {
    expect(elapsedDurationMs(session({ accumulatedDurationMs: 5_000 }), 4_000)).toBe(8_000)
  })

  it('shows accumulated time while paused', () => {
    expect(
      elapsedDurationMs(
        session({ status: 'paused', accumulatedDurationMs: 12_000, lastResumedAt: undefined }),
        99_000,
      ),
    ).toBe(12_000)
  })

  it('does not produce negative durations after clock changes', () => {
    expect(elapsedDurationMs(session({ lastResumedAt: 5_000 }), 1_000)).toBe(0)
    expect(() => assertValidDuration(-1)).toThrow(/negative/i)
  })

  it('formats hours, minutes, and seconds', () => {
    expect(formatClock(3_661_000)).toBe('01:01:01')
  })

  it('treats a session as belonging to the local start date', () => {
    const startedAt = new Date(2026, 11, 26, 9, 0, 0).getTime()
    expect(isTimerSessionOnDate(session({ startedAt }), '2026-12-26')).toBe(true)
    expect(isTimerSessionOnDate(session({ startedAt }), '2026-12-27')).toBe(false)
  })

  it('counts paused and running clocks toward tracked time', () => {
    expect(
      sumTrackedDurationMs(
        [
          session({ status: 'paused', accumulatedDurationMs: 4_000, lastResumedAt: undefined }),
          session({
            id: 'session-2',
            status: 'running',
            accumulatedDurationMs: 1_000,
            lastResumedAt: 2_000,
          }),
        ],
        5_000,
      ),
    ).toBe(8_000)
  })
})
