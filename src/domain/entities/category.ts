import type { SyncStatus } from '@/domain/value-objects/sync-status'

export interface Category {
  id: string
  name: string
  color: string
  createdAt: number
  updatedAt: number
  deletedAt?: number
  syncStatus: SyncStatus
}
