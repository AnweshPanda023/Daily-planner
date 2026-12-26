export const TASK_STATUSES = ['pending', 'completed', 'archived'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]
