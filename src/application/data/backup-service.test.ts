import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BackupService } from '@/application/data/backup-service'
import { TaskService } from '@/application/tasks/task-service'
import { createTestDatabase } from '@/test/db'

describe('BackupService', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>

  beforeEach(async () => {
    context = await createTestDatabase()
  })

  afterEach(async () => {
    await context.close()
  })

  it('exports and restores tasks through validated JSON', async () => {
    const tasks = new TaskService(context.tasks, context.subtasks, context.unitOfWork)
    const backup = new BackupService(context.unitOfWork)
    await tasks.create({ title: 'Keep me', priority: 'medium' })

    const json = await backup.exportJson()
    await tasks.create({ title: 'Temporary', priority: 'low' })
    expect(await context.tasks.list()).toHaveLength(2)

    await backup.importJson(json)
    const restored = await context.tasks.list()
    expect(restored).toHaveLength(1)
    expect(restored[0]?.title).toBe('Keep me')
  })

  it('imports a version 1 backup after the recurring schema upgrade', async () => {
    const backup = new BackupService(context.unitOfWork)
    const v1 = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-26T00:00:00.000Z',
      data: {
        tasks: [
          {
            id: 'task-1',
            title: 'Legacy task',
            priority: 'medium',
            status: 'pending',
            createdAt: 1,
            updatedAt: 1,
            syncStatus: 'local',
          },
        ],
        categories: [],
        habits: [],
        habitLogs: [],
        notes: [],
        subtasks: [],
      },
    })

    await backup.importJson(v1)
    expect((await context.tasks.list())[0]?.title).toBe('Legacy task')
    expect(await context.series.list()).toHaveLength(0)
  })

  it('rejects invalid import files without changing data', async () => {
    const backup = new BackupService(context.unitOfWork)
    await expect(backup.importJson('{')).rejects.toThrow(/valid JSON/i)
    await expect(backup.importJson('{"version":1}')).rejects.toThrow(/validation/i)
  })
})
