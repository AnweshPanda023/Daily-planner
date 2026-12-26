import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TaskService } from '@/application/tasks/task-service'
import { createTestDatabase } from '@/test/db'

describe('TaskService', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>
  let service: TaskService

  beforeEach(async () => {
    context = await createTestDatabase()
    service = new TaskService(context.tasks, context.subtasks, context.unitOfWork)
  })

  afterEach(async () => {
    await context.close()
  })

  it('creates, updates, completes, and filters tasks', async () => {
    const created = await service.create({
      title: 'Ship Phase 3',
      priority: 'high',
      scheduledDate: '2026-12-26',
    })

    await service.create({ title: 'Low follow-up', priority: 'low' })
    await service.update(created.id, {
      title: 'Ship task management',
      priority: 'high',
      scheduledDate: '2026-12-26',
    })
    await service.setCompleted(created.id, true)

    const completed = await service.getById(created.id)
    expect(completed.status).toBe('completed')
    expect(completed.completedAt).toBeTypeOf('number')

    const highPriority = await service.list({ priority: 'high' })
    expect(highPriority).toHaveLength(1)
    expect(highPriority[0]?.title).toBe('Ship task management')

    const search = await service.list({ search: 'follow' })
    expect(search).toHaveLength(1)
    expect(search[0]?.title).toBe('Low follow-up')
  })

  it('soft-deletes tasks', async () => {
    const created = await service.create({ title: 'Remove me', priority: 'low' })
    await service.remove(created.id)
    await expect(service.getById(created.id)).rejects.toThrow(/not found/i)
  })

  it('manages subtasks', async () => {
    const created = await service.create({ title: 'Parent', priority: 'medium' })
    const subtask = await service.addSubtask(created.id, 'Draft outline')
    await service.setSubtaskCompleted(subtask.id, true)
    expect((await service.listSubtasks(created.id))[0]?.completed).toBe(true)
    await service.removeSubtask(subtask.id)
    expect(await service.listSubtasks(created.id)).toHaveLength(0)
  })
})

