import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TaskService } from '@/application/tasks/task-service'
import type { Task } from '@/domain/entities/task'
import { createTestDatabase } from '@/test/db'

describe('IndexedDB repositories', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>

  beforeEach(async () => {
    context = await createTestDatabase()
  })

  afterEach(async () => {
    await context.close()
  })

  it('persists and lists tasks while hiding tombstones', async () => {
    const timestamp = Date.now()
    const task: Task = {
      id: 'task-1',
      title: 'Write tests',
      priority: 'high',
      status: 'pending',
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }

    await context.tasks.save(task)
    expect(await context.tasks.getById('task-1')).toMatchObject({ title: 'Write tests' })

    await context.tasks.save({ ...task, deletedAt: timestamp, updatedAt: timestamp })
    expect(await context.tasks.getById('task-1')).toBeUndefined()
    expect(await context.tasks.list()).toHaveLength(0)
    expect(await context.db.tasks.get('task-1')).toMatchObject({ deletedAt: timestamp })
  })

  it('rejects duplicate habit logs for the same habit and date', async () => {
    const timestamp = Date.now()
    await context.habitLogs.save({
      id: 'log-1',
      habitId: 'habit-1',
      date: '2026-12-26',
      completed: true,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    })

    await expect(
      context.db.habitLogs.add({
        id: 'log-2',
        habitId: 'habit-1',
        date: '2026-12-26',
        completed: true,
        createdAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'local',
      }),
    ).rejects.toBeTruthy()
  })

  it('soft-deletes a task and its subtasks in one transaction', async () => {
    const service = new TaskService(context.tasks, context.subtasks, context.unitOfWork)
    const task = await service.create({ title: 'Parent', priority: 'medium' })
    await service.addSubtask(task.id, 'Child')

    await service.remove(task.id)

    expect(await context.tasks.getById(task.id)).toBeUndefined()
    expect(await context.subtasks.listByTask(task.id)).toHaveLength(0)
    expect(await context.db.subtasks.count()).toBe(1)
  })
})
