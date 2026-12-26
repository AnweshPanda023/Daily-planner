import type { SyncStatus } from '@/domain/value-objects/sync-status'

export interface Subtask {
  id: string
  taskId: string
  title: string
  completed: boolean
  createdAt: number
  updatedAt: number
  deletedAt?: number
  syncStatus: SyncStatus
}
