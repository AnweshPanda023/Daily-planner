import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HabitService } from '@/application/habits/habit-service'
import { createTestDatabase } from '@/test/db'

describe('HabitService', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>
  let service: HabitService

  beforeEach(async () => {
    context = await createTestDatabase()
    service = new HabitService(context.habits, context.habitLogs)
  })

  afterEach(async () => {
    await context.close()
  })

  it('prevents duplicate completion logs and calculates a daily streak', async () => {
    const habit = await service.create({
      name: 'Read',
      frequency: 'daily',
      targetDays: 1,
    })

    await service.complete(habit.id, '2026-12-24')
    await service.complete(habit.id, '2026-12-25')
    await expect(service.complete(habit.id, '2026-12-25')).rejects.toThrow(
      /already completed/i,
    )

    const stats = await service.getStats(habit.id, '2026-12-26')
    expect(stats.streak).toBe(2)
    expect(stats.completedToday).toBe(false)
  })

  it('updates and archives habits', async () => {
    const habit = await service.create({
      name: 'Read',
      frequency: 'daily',
      targetDays: 1,
    })

    const updated = await service.update(habit.id, {
      name: 'Read nightly',
      frequency: 'weekly',
      targetDays: 4,
    })
    expect(updated.name).toBe('Read nightly')
    expect(updated.targetDays).toBe(4)

    await service.archive(habit.id)
    expect(await service.listActive()).toHaveLength(0)
    expect((await service.getById(habit.id)).archivedAt).toBeTypeOf('number')
  })
})

