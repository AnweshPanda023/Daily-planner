import { z } from 'zod'
import { HABIT_FREQUENCIES } from '@/domain/value-objects/habit-frequency'
import { TASK_PRIORITIES } from '@/domain/value-objects/priority'
import { SYNC_STATUSES } from '@/domain/value-objects/sync-status'
import { TASK_STATUSES } from '@/domain/value-objects/task-status'

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const taskRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(TASK_STATUSES),
  dueDate: z.string().optional(),
  scheduledDate: localDate.optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
  completedAt: z.number().optional(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const categoryRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().min(1),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const habitRecordSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  frequency: z.enum(HABIT_FREQUENCIES),
  targetDays: z.number().int().min(1).max(7),
  createdAt: z.number(),
  updatedAt: z.number(),
  archivedAt: z.number().optional(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const habitLogRecordSchema = z.object({
  id: z.string().min(1),
  habitId: z.string().min(1),
  date: localDate,
  completed: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const noteRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string(),
  linkedTaskId: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const subtaskRecordSchema = z.object({
  id: z.string().min(1),
  taskId: z.string().min(1),
  title: z.string().min(1),
  completed: z.boolean(),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const backupFileSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  data: z.object({
    tasks: z.array(taskRecordSchema),
    categories: z.array(categoryRecordSchema),
    habits: z.array(habitRecordSchema),
    habitLogs: z.array(habitLogRecordSchema),
    notes: z.array(noteRecordSchema),
    subtasks: z.array(subtaskRecordSchema),
  }),
})

export type BackupFile = z.infer<typeof backupFileSchema>
