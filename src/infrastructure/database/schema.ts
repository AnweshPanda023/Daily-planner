export const DATABASE_NAME = 'momentum'
export const DATABASE_VERSION = 3

export const STORE_SCHEMA_V1 = {
  tasks: 'id, status, priority, categoryId, dueDate, scheduledDate, updatedAt, deletedAt',
  categories: 'id, name, updatedAt, deletedAt',
  habits: 'id, archivedAt, updatedAt, deletedAt',
  habitLogs: 'id, habitId, date, &[habitId+date], updatedAt',
  notes: 'id, linkedTaskId, updatedAt, deletedAt',
  subtasks: 'id, taskId, [taskId+createdAt], updatedAt, deletedAt',
} as const

export const STORE_SCHEMA_V2 = {
  ...STORE_SCHEMA_V1,
  tasks: `${STORE_SCHEMA_V1.tasks}, syncStatus`,
  categories: `${STORE_SCHEMA_V1.categories}, syncStatus`,
  habits: `${STORE_SCHEMA_V1.habits}, syncStatus`,
  habitLogs: `${STORE_SCHEMA_V1.habitLogs}, syncStatus`,
  notes: `${STORE_SCHEMA_V1.notes}, syncStatus`,
  subtasks: `${STORE_SCHEMA_V1.subtasks}, syncStatus`,
} as const

export const STORE_SCHEMA_V3 = {
  ...STORE_SCHEMA_V2,
  tasks: `${STORE_SCHEMA_V2.tasks}, seriesId, occurrenceDate, &[seriesId+occurrenceDate], skippedAt`,
  recurringSeries: 'id, pausedAt, updatedAt, deletedAt, syncStatus',
  timerSessions:
    'id, taskId, seriesId, status, startedAt, stoppedAt, updatedAt, deletedAt, syncStatus',
} as const
