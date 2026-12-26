import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RecurrenceService } from '@/application/recurrence/recurrence-service'
import { TaskService } from '@/application/tasks/task-service'
import { createTestDatabase } from '@/test/db'
import { addCalendarDays, todayInTimeZone } from '@/shared/utils/calendar-date'

describe('RecurrenceService', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>
  let recurrence: RecurrenceService
  let tasks: TaskService

  beforeEach(async () => {
    context = await createTestDatabase()
    recurrence = new RecurrenceService(
      context.series,
      context.tasks,
      context.subtasks,
      context.unitOfWork,
    )
    tasks = new TaskService(context.tasks, context.subtasks, context.unitOfWork, recurrence)
  })

  afterEach(async () => {
    await context.close()
  })

  it('creates a daily series without duplicating occurrences', async () => {
    const today = todayInTimeZone('UTC')
    const first = await tasks.create({
      title: 'Study DSA',
      priority: 'high',
      recurrence: {
        type: 'daily',
        interval: 1,
        startDate: today,
        timezone: 'UTC',
      },
    })

    await recurrence.generateDueOccurrences()
    await recurrence.generateDueOccurrences()
    const listed = await context.tasks.listBySeries(first.seriesId ?? '')
    const dates = listed.map((task) => task.occurrenceDate)
    expect(new Set(dates).size).toBe(dates.length)
    expect(listed.length).toBeGreaterThan(0)
  })

  it('keeps completing one occurrence from completing future ones', async () => {
    const today = todayInTimeZone('UTC')
    const first = await tasks.create({
      title: 'Gym',
      priority: 'medium',
      recurrence: {
        type: 'daily',
        interval: 1,
        startDate: today,
        timezone: 'UTC',
      },
    })
    await tasks.setCompleted(first.id, true)
    const remaining = (await context.tasks.listBySeries(first.seriesId ?? '')).filter(
      (task) => task.id !== first.id,
    )
    expect(remaining.every((task) => task.status === 'pending')).toBe(true)
  })

  it('edits and deletes with series scopes while keeping completed history', async () => {
    const today = todayInTimeZone('UTC')
    const first = await tasks.create({
      title: 'Plan',
      priority: 'medium',
      recurrence: {
        type: 'daily',
        interval: 1,
        startDate: today,
        timezone: 'UTC',
      },
    })
    await tasks.setCompleted(first.id, true)
    const future = (await context.tasks.listBySeries(first.seriesId ?? '')).find(
      (task) => task.id !== first.id,
    )
    expect(future).toBeTruthy()

    await recurrence.updateOccurrence(
      future!.id,
      { title: 'Plan review', priority: 'high' },
      'future',
    )
    expect((await tasks.getById(first.id)).title).toBe('Plan')
    expect((await tasks.getById(future!.id)).title).toBe('Plan review')

    await recurrence.deleteOccurrence(future!.id, 'series')
    expect(await context.tasks.getById(first.id)).toMatchObject({ status: 'completed' })
    await expect(tasks.getById(future!.id)).rejects.toThrow(/not found/i)
  })

  it('catches up a bounded window of missed occurrences after downtime', async () => {
    const today = todayInTimeZone('UTC')
    const start = addCalendarDays(today, -40)
    const first = await tasks.create({
      title: 'Catch up',
      priority: 'medium',
      recurrence: {
        type: 'daily',
        interval: 1,
        startDate: start,
        timezone: 'UTC',
      },
    })
    const occurrences = await context.tasks.listBySeries(first.seriesId ?? '')
    expect(occurrences.length).toBeLessThanOrEqual(45)
    expect(occurrences.some((task) => (task.occurrenceDate ?? '') < today)).toBe(true)
    expect(occurrences.every((task) => (task.occurrenceDate ?? '') >= addCalendarDays(today, -30))).toBe(
      true,
    )
  })

  it('rejects a series that sets both an end date and a maximum occurrence count', async () => {
    const today = todayInTimeZone('UTC')
    await expect(
      tasks.create({
        title: 'Limited',
        priority: 'medium',
        recurrence: {
          type: 'daily',
          interval: 1,
          startDate: today,
          endDate: today,
          maxOccurrences: 3,
          timezone: 'UTC',
        },
      }),
    ).rejects.toThrow(/end date or a maximum/i)
  })

  it('skips an occurrence without completing later ones', async () => {
    const today = todayInTimeZone('UTC')
    const first = await tasks.create({
      title: 'Review',
      priority: 'low',
      recurrence: {
        type: 'daily',
        interval: 1,
        startDate: today,
        timezone: 'UTC',
      },
    })
    await recurrence.skipOccurrence(first.id)
    expect((await tasks.getById(first.id)).skippedAt).toBeTypeOf('number')
    const later = (await context.tasks.listBySeries(first.seriesId ?? '')).filter(
      (task) => task.id !== first.id,
    )
    expect(later.every((task) => task.skippedAt === undefined)).toBe(true)
  })
})
