import { z } from 'zod'
import { HABIT_FREQUENCIES } from '@/domain/value-objects/habit-frequency'
import { TASK_PRIORITIES } from '@/domain/value-objects/priority'
import {
  CUSTOM_UNITS,
  MONTHLY_MODES,
  RECURRENCE_TYPES,
} from '@/domain/value-objects/recurrence'
import { SYNC_STATUSES } from '@/domain/value-objects/sync-status'
import { TASK_STATUSES } from '@/domain/value-objects/task-status'
import { TIMER_SOURCES, TIMER_STATUSES } from '@/domain/entities/timer-session'

const localDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const recurrenceRuleSchema = z.object({
  type: z.enum(RECURRENCE_TYPES),
  interval: z.number().int().min(1),
  weekdays: z.array(z.number().int().min(0).max(6)).optional(),
  monthlyMode: z.enum(MONTHLY_MODES).optional(),
  dayOfMonth: z.number().int().min(1).max(31).optional(),
  weekday: z.number().int().min(0).max(6).optional(),
  weekdayOrdinal: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(-1),
  ]).optional(),
  customUnit: z.enum(CUSTOM_UNITS).optional(),
  startDate: localDate,
  endDate: localDate.optional(),
  maxOccurrences: z.number().int().min(1).optional(),
  timezone: z.string().min(1),
})

export const taskRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(TASK_STATUSES),
  dueDate: z.string().optional(),
  scheduledDate: localDate.optional(),
  seriesId: z.string().optional(),
  occurrenceDate: localDate.optional(),
  estimatedMinutes: z.number().optional(),
  actualMinutes: z.number().optional(),
  skippedAt: z.number().optional(),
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

export const recurringSeriesRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  priority: z.enum(TASK_PRIORITIES),
  estimatedMinutes: z.number().optional(),
  dueTime: z.string().optional(),
  recurrence: recurrenceRuleSchema,
  pausedAt: z.number().optional(),
  generatedCount: z.number().int().min(0),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

export const timerSessionRecordSchema = z.object({
  id: z.string().min(1),
  taskId: z.string().min(1),
  seriesId: z.string().optional(),
  occurrenceDate: localDate.optional(),
  projectId: z.string().optional(),
  categoryId: z.string().optional(),
  source: z.enum(TIMER_SOURCES),
  status: z.enum(TIMER_STATUSES),
  startedAt: z.number(),
  lastResumedAt: z.number().optional(),
  pausedAt: z.number().optional(),
  resumedAt: z.number().optional(),
  stoppedAt: z.number().optional(),
  hiddenAt: z.number().optional(),
  accumulatedDurationMs: z.number().min(0),
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().optional(),
  syncStatus: z.enum(SYNC_STATUSES).optional(),
})

const backupDataV1Schema = z.object({
  tasks: z.array(taskRecordSchema),
  categories: z.array(categoryRecordSchema),
  habits: z.array(habitRecordSchema),
  habitLogs: z.array(habitLogRecordSchema),
  notes: z.array(noteRecordSchema),
  subtasks: z.array(subtaskRecordSchema),
})

export const backupFileV1Schema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  data: backupDataV1Schema,
})

export const backupFileV2Schema = z.object({
  version: z.literal(2),
  exportedAt: z.string(),
  data: backupDataV1Schema.extend({
    recurringSeries: z.array(recurringSeriesRecordSchema),
    timerSessions: z.array(timerSessionRecordSchema),
  }),
})

export const backupFileSchema = z.union([backupFileV1Schema, backupFileV2Schema])

export type BackupFile = z.infer<typeof backupFileSchema>
export type BackupFileV2 = z.infer<typeof backupFileV2Schema>
