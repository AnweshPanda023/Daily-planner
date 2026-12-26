export const SYNC_STATUSES = ['local', 'pending', 'synced'] as const
export type SyncStatus = (typeof SYNC_STATUSES)[number]
