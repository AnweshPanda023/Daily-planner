import type { SyncStatus } from '@/domain/value-objects/sync-status'

export const TIMER_STATUSES = ['running', 'paused', 'completed'] as const
export type TimerStatus = (typeof TIMER_STATUSES)[number]

export const TIMER_SOURCES = ['timer', 'manual'] as const
export type TimerSource = (typeof TIMER_SOURCES)[number]

export interface TimerSession {
  id: string
  taskId: string
  seriesId?: string
  occurrenceDate?: string
  projectId?: string
  categoryId?: string
  source: TimerSource
  status: TimerStatus
  startedAt: number
  lastResumedAt?: number
  pausedAt?: number
  resumedAt?: number
  stoppedAt?: number
  hiddenAt?: number
  accumulatedDurationMs: number
  createdAt: number
  updatedAt: number
  deletedAt?: number
  syncStatus: SyncStatus
}

export interface ManualTimeDraft {
  taskId: string
  durationMinutes: number
  occurredOn?: string
}
