import type { RecurrenceRule } from '@/domain/value-objects/recurrence'
import type { TaskPriority } from '@/domain/value-objects/priority'
import type { SyncStatus } from '@/domain/value-objects/sync-status'

export interface RecurringSeries {
  id: string
  title: string
  description?: string
  categoryId?: string
  priority: TaskPriority
  estimatedMinutes?: number
  dueTime?: string
  recurrence: RecurrenceRule
  pausedAt?: number
  generatedCount: number
  createdAt: number
  updatedAt: number
  deletedAt?: number
  syncStatus: SyncStatus
}

export interface RecurringSeriesDraft {
  title: string
  description?: string
  categoryId?: string
  priority: TaskPriority
  estimatedMinutes?: number
  dueDate?: string
  recurrence: RecurrenceRule
}
