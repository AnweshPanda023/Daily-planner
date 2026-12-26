import type { HabitFrequency } from '@/domain/value-objects/habit-frequency'
import type { SyncStatus } from '@/domain/value-objects/sync-status'

export interface Habit {
  id: string
  name: string
  description?: string
  frequency: HabitFrequency
  targetDays: number
  createdAt: number
  updatedAt: number
  archivedAt?: number
  deletedAt?: number
  syncStatus: SyncStatus
}

export interface HabitDraft {
  name: string
  description?: string
  frequency: HabitFrequency
  targetDays: number
}
