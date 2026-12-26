import type { TaskPriority } from '@/domain/value-objects/priority'
import type { RecurrenceRule } from '@/domain/value-objects/recurrence'
import type { SyncStatus } from '@/domain/value-objects/sync-status'
import type { TaskStatus } from '@/domain/value-objects/task-status'

export interface Task {
  id: string
  title: string
  description?: string
  categoryId?: string
  priority: TaskPriority
  status: TaskStatus
  dueDate?: string
  scheduledDate?: string
  seriesId?: string
  occurrenceDate?: string
  estimatedMinutes?: number
  actualMinutes?: number
  skippedAt?: number
  createdAt: number
  updatedAt: number
  completedAt?: number
  deletedAt?: number
  syncStatus: SyncStatus
}

export interface TaskDraft {
  title: string
  description?: string
  categoryId?: string
  priority: TaskPriority
  status?: TaskStatus
  dueDate?: string
  scheduledDate?: string
  estimatedMinutes?: number
  recurrence?: RecurrenceRule
}
