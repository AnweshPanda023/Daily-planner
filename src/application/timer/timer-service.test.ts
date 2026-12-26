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
    expect(stopped.status).toBe('paused')
    expect(stopped.taskId).toBe(task.id)
    expect(stopped.hiddenAt).toBeGreaterThan(0)
    expect(stopped.accumulatedDurationMs).toBeGreaterThanOrEqual(paused.accumulatedDurationMs)
    expect(await timer.getActive()).toBeUndefined()
    expect((await timer.getTaskClock(task.id)).status).toBe('paused')
    expect((await timer.getTaskClock(task.id)).elapsedMs).toBe(stopped.accumulatedDurationMs)
    expect((await tasks.getById(task.id)).actualMinutes).toBeGreaterThanOrEqual(0)
    expect(await timer.listByTask(task.id)).toHaveLength(1)

    const resumedAgain = await timer.start(task.id)
    expect(resumedAgain.id).toBe(started.id)
    expect(resumedAgain.status).toBe('running')
    expect(await timer.getActive()).toBeDefined()
  })

  it('pauses the previous task without resetting its saved time', async () => {
    const first = await tasks.create({ title: 'One', priority: 'medium' })
    const second = await tasks.create({ title: 'Two', priority: 'medium' })
    const firstStarted = await timer.start(first.id)
    await new Promise((resolve) => setTimeout(resolve, 25))
    const firstPaused = await timer.pause()
    expect(firstPaused.accumulatedDurationMs).toBeGreaterThan(0)

    const secondStarted = await timer.start(second.id)
    expect(secondStarted.taskId).toBe(second.id)
    expect(secondStarted.status).toBe('running')

    const firstClock = await timer.getTaskClock(first.id)
    expect(firstClock.status).toBe('paused')
    expect(firstClock.elapsedMs).toBe(firstPaused.accumulatedDurationMs)
    expect(firstClock.session?.id).toBe(firstStarted.id)

    const recovered = new TimerService(context.sessions, context.tasks, context.unitOfWork)
    const active = await recovered.getActive()
    expect(active?.session.taskId).toBe(second.id)
    expect(active?.session.status).toBe('running')

    await timer.start(first.id)
    const resumedFirst = await timer.getTaskClock(first.id)
    expect(resumedFirst.status).toBe('running')
    expect(resumedFirst.elapsedMs).toBeGreaterThanOrEqual(firstPaused.accumulatedDurationMs)
    expect((await timer.getTaskClock(second.id)).status).toBe('paused')
  })

  it('hides the overlay after stop and keeps each task clock saved', async () => {
    const first = await tasks.create({ title: 'One', priority: 'medium' })
    const second = await tasks.create({ title: 'Two', priority: 'medium' })
    await timer.start(first.id)
    await new Promise((resolve) => setTimeout(resolve, 25))
    await timer.stop()
    expect(await timer.getActive()).toBeUndefined()
    expect((await timer.getTaskClock(first.id)).elapsedMs).toBeGreaterThan(0)

    await timer.start(second.id)
    await timer.stop()
    expect(await timer.getActive()).toBeUndefined()
    expect((await timer.getTaskClock(first.id)).status).toBe('paused')
    expect((await timer.getTaskClock(second.id)).status).toBe('paused')
  })

  it('resets only the selected task clock', async () => {
    const first = await tasks.create({ title: 'One', priority: 'medium' })
    const second = await tasks.create({ title: 'Two', priority: 'medium' })
    await timer.start(first.id)
    await timer.pause()
    await timer.start(second.id)
    await timer.pause()

    await timer.reset(first.id)
    expect((await timer.getTaskClock(first.id)).status).toBe('idle')
    expect((await timer.getTaskClock(first.id)).elapsedMs).toBe(0)
    expect((await timer.getTaskClock(second.id)).status).toBe('paused')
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

  it('saves a previous-day timer and starts the new day at zero', async () => {
    const task = await tasks.create({ title: 'Carry check', priority: 'medium' })
    const started = await timer.start(task.id)
    await new Promise((resolve) => setTimeout(resolve, 25))
    const paused = await timer.pause()
    expect(paused.accumulatedDurationMs).toBeGreaterThan(0)

    const open = await context.sessions.getOpenByTask(task.id)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    await context.sessions.save({
      ...open!,
      startedAt: yesterday.getTime(),
      pausedAt: yesterday.getTime(),
      updatedAt: yesterday.getTime(),
    })

    expect((await timer.getTaskClock(task.id)).status).toBe('idle')
    expect((await timer.getTaskClock(task.id)).elapsedMs).toBe(0)
    expect(await timer.getActive()).toBeUndefined()

    const history = await timer.listByTask(task.id)
    expect(history).toHaveLength(1)
    expect(history[0]?.id).toBe(started.id)
    expect(history[0]?.status).toBe('completed')
    expect(history[0]?.accumulatedDurationMs).toBe(paused.accumulatedDurationMs)
    expect((await tasks.getById(task.id)).actualMinutes).toBeGreaterThanOrEqual(0)

    await expect(timer.resume(task.id)).rejects.toThrow()
    await expect(timer.reset(task.id)).rejects.toThrow()

    const restarted = await timer.start(task.id)
    expect(restarted.id).not.toBe(started.id)
    expect(restarted.accumulatedDurationMs).toBe(0)
    expect((await timer.getTaskClock(task.id)).status).toBe('running')
    expect(await timer.listByTask(task.id)).toHaveLength(2)
  })

  it('resets only today’s clock for the current task', async () => {
    const first = await tasks.create({ title: 'Today one', priority: 'medium' })
    const second = await tasks.create({ title: 'Today two', priority: 'medium' })
    await timer.start(first.id)
    await timer.pause()
    const firstOpen = await context.sessions.getOpenByTask(first.id)
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    await context.sessions.save({
      ...firstOpen!,
      startedAt: yesterday.getTime(),
      pausedAt: yesterday.getTime(),
      updatedAt: yesterday.getTime(),
    })

    await timer.start(second.id)
    await timer.pause()
    await timer.reset(second.id)

    expect((await timer.getTaskClock(second.id)).status).toBe('idle')
    const firstHistory = await timer.listByTask(first.id)
    expect(firstHistory[0]?.status).toBe('completed')
    expect(firstHistory[0]?.accumulatedDurationMs).toBeGreaterThanOrEqual(0)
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
