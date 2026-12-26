import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TaskService } from '@/application/tasks/task-service'
import { TimerService } from '@/application/timer/timer-service'
import { createTestDatabase } from '@/test/db'

describe('TimerService', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>
  let tasks: TaskService
  let timer: TimerService

  beforeEach(async () => {
    context = await createTestDatabase()
    tasks = new TaskService(context.tasks, context.subtasks, context.unitOfWork)
    timer = new TimerService(context.sessions, context.tasks, context.unitOfWork)
  })

  afterEach(async () => {
    await context.close()
  })

  it('starts, pauses, resumes, and stops a session for the task', async () => {
    const task = await tasks.create({ title: 'Study DSA', priority: 'high' })
    const started = await timer.start(task.id)
    expect(started.status).toBe('running')

    const paused = await timer.pause()
    expect(paused.status).toBe('paused')
    expect(paused.accumulatedDurationMs).toBeGreaterThanOrEqual(0)

    const resumed = await timer.resume()
    expect(resumed.status).toBe('running')

    const stopped = await timer.stop()
    expect(stopped.status).toBe('completed')
    expect(stopped.taskId).toBe(task.id)
    expect((await tasks.getById(task.id)).actualMinutes).toBeGreaterThanOrEqual(0)
    expect(await timer.listByTask(task.id)).toHaveLength(1)
  })

  it('prevents multiple active timers and restores an active session', async () => {
    const first = await tasks.create({ title: 'One', priority: 'medium' })
    const second = await tasks.create({ title: 'Two', priority: 'medium' })
    await timer.start(first.id)
    await expect(timer.start(second.id)).rejects.toThrow(/already active/i)

    const recovered = new TimerService(context.sessions, context.tasks, context.unitOfWork)
    const active = await recovered.getActive()
    expect(active?.session.taskId).toBe(first.id)
    expect(active?.session.status).toBe('running')
  })

  it('adds manual time without overwriting existing sessions', async () => {
    const task = await tasks.create({ title: 'Write', priority: 'low' })
    await timer.addManualEntry({ taskId: task.id, durationMinutes: 25 })
    await timer.addManualEntry({ taskId: task.id, durationMinutes: 10 })
    expect(await timer.listByTask(task.id)).toHaveLength(2)
    expect((await tasks.getById(task.id)).actualMinutes).toBe(35)
  })

  it('rejects invalid manual durations', async () => {
    const task = await tasks.create({ title: 'Write', priority: 'low' })
    await expect(
      timer.addManualEntry({ taskId: task.id, durationMinutes: 0 }),
    ).rejects.toThrow(/greater than zero/i)
  })

  it('stops and saves a session after the timed task is deleted', async () => {
    const task = await tasks.create({ title: 'Draft', priority: 'medium' })
    await timer.start(task.id)
    await tasks.remove(task.id)

    const stopped = await timer.stop()
    expect(stopped.status).toBe('completed')
    expect(stopped.taskId).toBe(task.id)
    expect(await timer.getActive()).toBeUndefined()
  })

  it('resets an active session after the timed task is deleted', async () => {
    const task = await tasks.create({ title: 'Scratch', priority: 'low' })
    await timer.start(task.id)
    await tasks.remove(task.id)

    await timer.reset()
    expect(await timer.getActive()).toBeUndefined()
  })

  it('clears an orphaned timer when the timed task is gone', async () => {
    const task = await tasks.create({ title: 'Orphan', priority: 'medium' })
    await timer.start(task.id)
    await tasks.remove(task.id)

    const stopped = await timer.stopIfOrphaned()
    expect(stopped?.status).toBe('completed')
    expect(await timer.getActive()).toBeUndefined()
  })
})
