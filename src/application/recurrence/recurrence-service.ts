import type { RecurringSeries, RecurringSeriesDraft } from '@/domain/entities/recurring-series'
import type { Task, TaskDraft } from '@/domain/entities/task'
import type { RecurringSeriesRepository } from '@/domain/repositories/recurring-series-repository'
import type { SubtaskRepository } from '@/domain/repositories/subtask-repository'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import type { UnitOfWork } from '@/domain/repositories/unit-of-work'
import {
  describeRecurrence,
  listOccurrenceDates,
  nextOccurrenceDate,
  validateRecurrenceRule,
} from '@/domain/services/recurrence'
import type { EditScope } from '@/domain/value-objects/recurrence'
import {
  CATCH_UP_DAYS,
  LOOKAHEAD_DAYS,
} from '@/domain/value-objects/recurrence'
import { NotFoundError, ValidationError } from '@/shared/errors/AppError'
import {
  addCalendarDays,
  maxCalendarDate,
  minCalendarDate,
  todayInTimeZone,
} from '@/shared/utils/calendar-date'
import { createId } from '@/shared/utils/id'
import { now } from '@/shared/utils/time'

export interface RecurrenceDetails {
  series: RecurringSeries
  description: string
  nextOccurrence?: string
  paused: boolean
}

export class RecurrenceService {
  private readonly series: RecurringSeriesRepository
  private readonly tasks: TaskRepository
  private readonly subtasks: SubtaskRepository
  private readonly unitOfWork: UnitOfWork

  constructor(
    series: RecurringSeriesRepository,
    tasks: TaskRepository,
    subtasks: SubtaskRepository,
    unitOfWork: UnitOfWork,
  ) {
    this.series = series
    this.tasks = tasks
    this.subtasks = subtasks
    this.unitOfWork = unitOfWork
  }

  async generateDueOccurrences(): Promise<void> {
    const allSeries = await this.series.list()
    for (const item of allSeries) {
      await this.generateForSeries(item)
    }
  }

  async createSeries(draft: RecurringSeriesDraft): Promise<Task> {
    const title = draft.title.trim()
    if (!title) throw new ValidationError('Task title is required.')
    const recurrence = validateRecurrenceRule(draft.recurrence)
    if (recurrence.endDate && recurrence.maxOccurrences !== undefined) {
      throw new ValidationError(
        'Choose either an end date or a maximum number of occurrences.',
      )
    }
    const timestamp = now()
    const series: RecurringSeries = {
      id: createId(),
      title,
      description: draft.description?.trim() || undefined,
      categoryId: draft.categoryId || undefined,
      priority: draft.priority,
      estimatedMinutes: draft.estimatedMinutes,
      dueTime: extractDueTime(draft.dueDate),
      recurrence,
      generatedCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }

    await this.unitOfWork.runInTransaction(async () => {
      await this.series.save(series)
      await this.generateForSeries(series)
    })

    const occurrences = (await this.tasks.listBySeries(series.id)).sort((left, right) =>
      (left.occurrenceDate ?? '').localeCompare(right.occurrenceDate ?? ''),
    )
    const first = occurrences[0]
    if (!first) {
      throw new ValidationError('No occurrence could be generated for this recurrence.')
    }
    return first
  }

  async getDetails(seriesId: string): Promise<RecurrenceDetails> {
    const series = await this.requireSeries(seriesId)
    const today = todayInTimeZone(series.recurrence.timezone)
    return {
      series,
      description: describeRecurrence(series.recurrence),
      nextOccurrence: nextOccurrenceDate(
        series.recurrence,
        today,
        series.generatedCount,
      ),
      paused: series.pausedAt !== undefined,
    }
  }

  async updateOccurrence(
    taskId: string,
    draft: TaskDraft,
    scope: EditScope,
  ): Promise<Task> {
    const task = await this.requireTask(taskId)
    if (!task.seriesId) {
      throw new ValidationError('This task is not part of a recurring series.')
    }
    const series = await this.requireSeries(task.seriesId)
    const title = draft.title.trim()
    if (!title) throw new ValidationError('Task title is required.')
    const timestamp = now()

    if (scope === 'occurrence') {
      const updated: Task = {
        ...task,
        title,
        description: draft.description?.trim() || undefined,
        categoryId: draft.categoryId || undefined,
        priority: draft.priority,
        status: draft.status ?? task.status,
        dueDate: draft.dueDate || undefined,
        scheduledDate: draft.scheduledDate || task.scheduledDate,
        estimatedMinutes: draft.estimatedMinutes,
        updatedAt: timestamp,
        completedAt:
          (draft.status ?? task.status) === 'completed'
            ? (task.completedAt ?? timestamp)
            : undefined,
        syncStatus: 'pending',
      }
      await this.tasks.save(updated)
      return updated
    }

    const recurrence = draft.recurrence
      ? validateRecurrenceRule(draft.recurrence)
      : series.recurrence
    const updatedSeries: RecurringSeries = {
      ...series,
      title,
      description: draft.description?.trim() || undefined,
      categoryId: draft.categoryId || undefined,
      priority: draft.priority,
      estimatedMinutes: draft.estimatedMinutes,
      dueTime: extractDueTime(draft.dueDate) ?? series.dueTime,
      recurrence,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }

    await this.unitOfWork.runInTransaction(async () => {
      await this.series.save(updatedSeries)
      const occurrences = await this.tasks.listBySeries(series.id)
      const updates = occurrences
        .filter((occurrence) => occurrence.status !== 'completed' && occurrence.skippedAt === undefined)
        .filter((occurrence) => {
          if (scope === 'series') return true
          return (occurrence.occurrenceDate ?? '') >= (task.occurrenceDate ?? '')
        })
        .map((occurrence) => ({
          ...occurrence,
          title,
          description: draft.description?.trim() || undefined,
          categoryId: draft.categoryId || undefined,
          priority: draft.priority,
          estimatedMinutes: draft.estimatedMinutes,
          dueDate: dueDateForOccurrence(
            occurrence.occurrenceDate ?? occurrence.scheduledDate ?? recurrence.startDate,
            updatedSeries.dueTime,
          ),
          updatedAt: timestamp,
          syncStatus: 'pending' as const,
        }))
      if (updates.length > 0) {
        await this.tasks.saveMany(updates)
      }
      await this.generateForSeries(updatedSeries)
    })

    return this.requireTask(taskId)
  }

  async deleteOccurrence(taskId: string, scope: EditScope): Promise<void> {
    const task = await this.requireTask(taskId)
    if (!task.seriesId) {
      throw new ValidationError('This task is not part of a recurring series.')
    }
    const series = await this.requireSeries(task.seriesId)
    const timestamp = now()

    await this.unitOfWork.runInTransaction(async () => {
      if (scope === 'occurrence') {
        await this.softDeleteTask(task, timestamp)
        return
      }

      const occurrences = await this.tasks.listBySeries(series.id)
      const targets = occurrences.filter((occurrence) => {
        if (occurrence.status === 'completed') return false
        if (scope === 'series') return true
        return (occurrence.occurrenceDate ?? '') >= (task.occurrenceDate ?? '')
      })
      for (const occurrence of targets) {
        await this.softDeleteTask(occurrence, timestamp)
      }

      if (scope === 'future') {
        const endDate = addCalendarDays(task.occurrenceDate ?? series.recurrence.startDate, -1)
        await this.series.save({
          ...series,
          recurrence: {
            ...series.recurrence,
            endDate:
              endDate < series.recurrence.startDate
                ? series.recurrence.startDate
                : endDate,
          },
          pausedAt: series.pausedAt ?? timestamp,
          updatedAt: timestamp,
          syncStatus: 'pending',
        })
        return
      }

      await this.series.save({
        ...series,
        deletedAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'pending',
      })
    })
  }

  async skipOccurrence(taskId: string): Promise<Task> {
    const task = await this.requireTask(taskId)
    if (!task.seriesId) {
      throw new ValidationError('Only recurring occurrences can be skipped.')
    }
    if (task.status === 'completed') {
      throw new ValidationError('A completed occurrence cannot be skipped.')
    }
    const timestamp = now()
    const updated: Task = {
      ...task,
      skippedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.tasks.save(updated)
    return updated
  }

  async pauseSeries(seriesId: string): Promise<RecurringSeries> {
    const series = await this.requireSeries(seriesId)
    const timestamp = now()
    const updated = {
      ...series,
      pausedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending' as const,
    }
    await this.series.save(updated)
    return updated
  }

  async resumeSeries(seriesId: string): Promise<RecurringSeries> {
    const series = await this.requireSeries(seriesId)
    const timestamp = now()
    const updated: RecurringSeries = {
      ...series,
      pausedAt: undefined,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.unitOfWork.runInTransaction(async () => {
      await this.series.save(updated)
      await this.generateForSeries(updated)
    })
    return this.requireSeries(seriesId)
  }

  private async generateForSeries(series: RecurringSeries): Promise<void> {
    if (series.deletedAt !== undefined || series.pausedAt !== undefined) return

    const existing = await this.tasks.listBySeriesIncludingDeleted(series.id)
    const existingDates = new Set(
      existing
        .map((task) => task.occurrenceDate)
        .filter((date): date is string => Boolean(date)),
    )
    const alreadyGenerated = existing.length
    const today = todayInTimeZone(series.recurrence.timezone)
    const lookaheadEnd = addCalendarDays(today, LOOKAHEAD_DAYS)
    const catchUpStart = addCalendarDays(today, -CATCH_UP_DAYS)
    const dates =
      series.recurrence.startDate > lookaheadEnd
        ? optionalDate(
            nextOccurrenceDate(series.recurrence, series.recurrence.startDate, alreadyGenerated),
          )
        : listOccurrenceDates(
            series.recurrence,
            maxCalendarDate(series.recurrence.startDate, catchUpStart),
            series.recurrence.endDate
              ? minCalendarDate(lookaheadEnd, series.recurrence.endDate)
              : lookaheadEnd,
            alreadyGenerated,
          )

    const timestamp = now()
    const created: Task[] = []
    for (const date of dates) {
      if (existingDates.has(date)) continue
      if (
        series.recurrence.maxOccurrences !== undefined &&
        alreadyGenerated + created.length >= series.recurrence.maxOccurrences
      ) {
        break
      }
      created.push({
        id: createId(),
        title: series.title,
        description: series.description,
        categoryId: series.categoryId,
        priority: series.priority,
        status: 'pending',
        dueDate: dueDateForOccurrence(date, series.dueTime),
        scheduledDate: date,
        seriesId: series.id,
        occurrenceDate: date,
        estimatedMinutes: series.estimatedMinutes,
        createdAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'local',
      })
    }

    if (created.length > 0) {
      await this.tasks.saveMany(created)
    }

    const generatedCount = (await this.tasks.listBySeriesIncludingDeleted(series.id)).length
    if (generatedCount !== series.generatedCount) {
      await this.series.save({
        ...series,
        generatedCount,
        updatedAt: timestamp,
        syncStatus: 'pending',
      })
    }
  }

  private async softDeleteTask(task: Task, timestamp: number): Promise<void> {
    await this.tasks.save({
      ...task,
      deletedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    })
    const related = await this.subtasks.listByTask(task.id)
    await this.subtasks.saveMany(
      related.map((subtask) => ({
        ...subtask,
        deletedAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'pending',
      })),
    )
  }

  private async requireSeries(id: string): Promise<RecurringSeries> {
    const series = await this.series.getById(id)
    if (!series) throw new NotFoundError('Recurring series', id)
    return series
  }

  private async requireTask(id: string): Promise<Task> {
    const task = await this.tasks.getById(id)
    if (!task) throw new NotFoundError('Task', id)
    return task
  }
}

function optionalDate(value: string | undefined): string[] {
  return value ? [value] : []
}

function extractDueTime(dueDate: string | undefined): string | undefined {
  if (!dueDate) return undefined
  const date = new Date(dueDate)
  if (Number.isNaN(date.getTime())) return undefined
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function dueDateForOccurrence(date: string, dueTime: string | undefined): string | undefined {
  if (!dueTime) return undefined
  const [hours, minutes] = dueTime.split(':').map(Number)
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year ?? 0, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0).toISOString()
}
