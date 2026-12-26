export interface BackupSnapshot {
  tasks: unknown[]
  categories: unknown[]
  habits: unknown[]
  habitLogs: unknown[]
  notes: unknown[]
  subtasks: unknown[]
}

export interface UnitOfWork {
  runInTransaction<T>(work: () => Promise<T>): Promise<T>
  exportAll(): Promise<BackupSnapshot>
  replaceAll(snapshot: BackupSnapshot): Promise<void>
}
