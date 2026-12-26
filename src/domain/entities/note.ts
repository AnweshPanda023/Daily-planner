import type { SyncStatus } from '@/domain/value-objects/sync-status'

export interface Note {
  id: string
  title: string
  content: string
  linkedTaskId?: string
  createdAt: number
  updatedAt: number
  deletedAt?: number
  syncStatus: SyncStatus
}

export interface NoteDraft {
  title: string
  content: string
  linkedTaskId?: string
}
