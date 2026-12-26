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

  it('rejects invalid import files without changing data', async () => {
    const backup = new BackupService(context.unitOfWork)
    await expect(backup.importJson('{')).rejects.toThrow(/valid JSON/i)
    await expect(backup.importJson('{"version":1}')).rejects.toThrow(/validation/i)
  })
})
