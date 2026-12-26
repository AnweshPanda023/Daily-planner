import type { SyncStatus } from '@/domain/value-objects/sync-status'

export interface HabitLog {
  id: string
  habitId: string
  date: string
  completed: boolean
  createdAt: number
  updatedAt: number
  syncStatus: SyncStatus
}
