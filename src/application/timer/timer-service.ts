import type { ManualTimeDraft, TimerSession } from '@/domain/entities/timer-session'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import type { TimerSessionRepository } from '@/domain/repositories/timer-session-repository'
import type { UnitOfWork } from '@/domain/repositories/unit-of-work'
import {
  assertValidDuration,
  elapsedDurationMs,
  isTimerSessionOnDate,
  minutesFromMs,
  sumTrackedDurationMs,
} from '@/domain/services/timer'
import { NotFoundError, ValidationError } from '@/shared/errors/AppError'
import { parseCalendarDate } from '@/shared/utils/calendar-date'
import { toLocalDateString } from '@/shared/utils/date'
import { createId } from '@/shared/utils/id'
import { now } from '@/shared/utils/time'
import { todayLocalDate } from '@/shared/utils/today'

export interface ActiveTimerView {
  session: TimerSession
  taskTitle: string
  elapsedMs: number
}

export interface TaskTimerClock {
  session?: TimerSession
  elapsedMs: number
  status: 'idle' | 'running' | 'paused'
}

export class TimerService {
  private readonly sessions: TimerSessionRepository
  private readonly tasks: TaskRepository
  private readonly unitOfWork: UnitOfWork

  constructor(
    sessions: TimerSessionRepository,
    tasks: TaskRepository,
    unitOfWork: UnitOfWork,
  ) {
    this.sessions = sessions
    this.tasks = tasks
    this.unitOfWork = unitOfWork
  }

  async getActive(nowMs = now()): Promise<ActiveTimerView | undefined> {
    await this.settlePreviousDayTimers()
    const session = await this.getTodayVisibleSession()
    if (!session) return undefined
    const task = await this.tasks.getByIdIncludingDeleted(session.taskId)
    return {
      session,
      taskTitle: task?.deletedAt ? `${task.title} (deleted)` : (task?.title ?? 'Task'),
      elapsedMs: elapsedDurationMs(session, nowMs),
    }
  }

  async getOverview(today: string): Promise<{
    todayFocusMs: number
    recent: Array<TimerSession & { taskTitle: string }>
  }> {
    await this.settlePreviousDayTimers()
    const sessions = (await this.sessions.list())
      .filter((session) => session.status === 'completed')
      .sort(
        (left, right) =>
          (right.stoppedAt ?? right.startedAt) - (left.stoppedAt ?? left.startedAt),
      )
    const openSessions = await this.sessions.listOpen()
    const trackedToday = [...sessions, ...openSessions].filter((session) => {
      const stamp = session.stoppedAt ?? session.pausedAt ?? session.updatedAt ?? session.startedAt
      return toLocalDateString(new Date(stamp)) === today
    })
    const todayFocusMs = sumTrackedDurationMs(trackedToday, now())

    const recent = await Promise.all(
      sessions.slice(0, 5).map(async (session) => {
        const task = await this.tasks.getByIdIncludingDeleted(session.taskId)
        return { ...session, taskTitle: task?.title ?? 'Task' }
      }),
    )

    return { todayFocusMs, recent }
  }

  async listByTask(taskId: string): Promise<TimerSession[]> {
    await this.requireTask(taskId)
    await this.settlePreviousDayTimers()
    return (await this.sessions.listByTask(taskId))
      .filter(
        (session) =>
          session.status === 'completed' ||
          session.status === 'paused' ||
          session.status === 'running',
      )
      .sort((left, right) => (right.stoppedAt ?? right.updatedAt) - (left.stoppedAt ?? left.updatedAt))
  }

  async getTaskClock(taskId: string, nowMs = now()): Promise<TaskTimerClock> {
    await this.requireTask(taskId)
    await this.settlePreviousDayTimers()
    const session = await this.getTodayOpenSession(taskId)
    if (!session) {
      return { elapsedMs: 0, status: 'idle' }
    }
    return {
      session,
      elapsedMs: elapsedDurationMs(session, nowMs),
      status: session.status === 'running' ? 'running' : 'paused',
    }
  }

  async start(taskId: string): Promise<TimerSession> {
    const task = await this.requireTask(taskId)
    await this.settlePreviousDayTimers()
    return this.unitOfWork.runInTransaction(async () => {
      const timestamp = now()
      const today = todayLocalDate()
      const running = (await this.sessions.listOpen()).find(
        (session) => session.status === 'running' && isTimerSessionOnDate(session, today),
      )
      if (running?.taskId === taskId) {
        return running
      }
      if (running) {
        await this.pauseSession(running, timestamp)
      }

      const open = await this.getTodayOpenSession(taskId)
      if (open) {
        return this.resumeSession(open, timestamp)
      }

      const session: TimerSession = {
        id: createId(),
        taskId: task.id,
        seriesId: task.seriesId,
        occurrenceDate: task.occurrenceDate,
        categoryId: task.categoryId,
        source: 'timer',
        status: 'running',
        startedAt: timestamp,
        lastResumedAt: timestamp,
        accumulatedDurationMs: 0,
        createdAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'local',
      }
      await this.sessions.save(session)
      return session
    })
  }

  async pause(): Promise<TimerSession> {
    await this.settlePreviousDayTimers()
    const session = await this.requireRunning()
    return this.unitOfWork.runInTransaction(async () => this.pauseSession(session, now()))
  }

  async resume(taskId?: string): Promise<TimerSession> {
    await this.settlePreviousDayTimers()
    return this.unitOfWork.runInTransaction(async () => {
      const timestamp = now()
      const today = todayLocalDate()
      const target = taskId
        ? await this.getTodayOpenSession(taskId)
        : await this.getTodayVisibleSession()
      if (!target) throw new NotFoundError('Active timer', taskId ?? 'current')
      if (!isTimerSessionOnDate(target, today)) {
        throw new ValidationError('Resume is available only for today’s timer on this task.')
      }
      if (taskId && target.taskId !== taskId) {
        throw new ValidationError('Resume is available only for the current task.')
      }
      if (target.status !== 'paused') {
        throw new ValidationError('Only a paused timer can be resumed.')
      }
      const running = (await this.sessions.listOpen()).find(
        (session) => session.status === 'running' && isTimerSessionOnDate(session, today),
      )
      if (running && running.id !== target.id) {
        await this.pauseSession(running, timestamp)
      }
      return this.resumeSession(target, timestamp)
    })
  }

  async stop(): Promise<TimerSession> {
    await this.settlePreviousDayTimers()
    const session =
      (await this.getTodayVisibleSession()) ??
      (await this.sessions.listOpen()).find((item) => item.status === 'running')
    if (!session) throw new NotFoundError('Active timer', 'current')
    const task = await this.tasks.getById(session.taskId)
    if (!task) {
      return this.unitOfWork.runInTransaction(async () => this.completeSession(session, now()))
    }
    return this.unitOfWork.runInTransaction(async () => this.hideSession(session, now()))
  }

  async stopIfOrphaned(): Promise<TimerSession | undefined> {
    await this.settlePreviousDayTimers()
    const open = await this.sessions.listOpen()
    let completed: TimerSession | undefined
    for (const session of open) {
      const task = await this.tasks.getById(session.taskId)
      if (task) continue
      completed = await this.completeSession(session, now())
    }
    return completed
  }

  async reset(taskId?: string): Promise<void> {
    await this.settlePreviousDayTimers()
    const today = todayLocalDate()
    const session = taskId
      ? await this.getTodayOpenSession(taskId)
      : await this.getTodayVisibleSession()
    if (!session) throw new NotFoundError('Active timer', taskId ?? 'current')
    if (!isTimerSessionOnDate(session, today)) {
      throw new ValidationError('Reset is available only for today’s timer on this task.')
    }
    if (taskId && session.taskId !== taskId) {
      throw new ValidationError('Reset is available only for the current task.')
    }
    const timestamp = now()
    await this.unitOfWork.runInTransaction(async () => {
      await this.sessions.save({
        ...session,
        deletedAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'pending',
      })
      await this.refreshTaskActualMinutes(session.taskId)
    })
  }

  async addManualEntry(draft: ManualTimeDraft): Promise<TimerSession> {
    const task = await this.requireTask(draft.taskId)
    if (!Number.isFinite(draft.durationMinutes) || draft.durationMinutes <= 0) {
      throw new ValidationError('Manual time must be greater than zero minutes.')
    }
    const durationMs = assertValidDuration(draft.durationMinutes * 60_000)
    const timestamp = now()
    const occurred = draft.occurredOn
      ? dateAtNoon(draft.occurredOn)
      : timestamp

    const session: TimerSession = {
      id: createId(),
      taskId: task.id,
      seriesId: task.seriesId,
      occurrenceDate: task.occurrenceDate,
      categoryId: task.categoryId,
      source: 'manual',
      status: 'completed',
      startedAt: occurred,
      stoppedAt: occurred + durationMs,
      accumulatedDurationMs: durationMs,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }

    await this.unitOfWork.runInTransaction(async () => {
      await this.sessions.save(session)
      await this.refreshTaskActualMinutes(task.id)
    })
    return session
  }

  private async refreshTaskActualMinutes(taskId: string): Promise<void> {
    const task = await this.tasks.getById(taskId)
    if (!task) return
    const sessions = await this.sessions.listByTask(taskId)
    await this.tasks.save({
      ...task,
      actualMinutes: minutesFromMs(sumTrackedDurationMs(sessions, now())),
      updatedAt: now(),
      syncStatus: 'pending',
    })
  }

  private async pauseSession(session: TimerSession, timestamp: number): Promise<TimerSession> {
    const updated: TimerSession = {
      ...session,
      status: 'paused',
      pausedAt: timestamp,
      accumulatedDurationMs: assertValidDuration(elapsedDurationMs(session, timestamp)),
      lastResumedAt: undefined,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    delete updated.hiddenAt
    await this.sessions.save(updated)
    await this.refreshTaskActualMinutes(session.taskId)
    return updated
  }

  private async resumeSession(session: TimerSession, timestamp: number): Promise<TimerSession> {
    const updated: TimerSession = {
      ...session,
      status: 'running',
      resumedAt: timestamp,
      lastResumedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    delete updated.hiddenAt
    await this.sessions.save(updated)
    return updated
  }

  private async completeSession(session: TimerSession, timestamp: number): Promise<TimerSession> {
    const duration = assertValidDuration(elapsedDurationMs(session, timestamp))
    const completed: TimerSession = {
      ...session,
      status: 'completed',
      stoppedAt: timestamp,
      lastResumedAt: undefined,
      accumulatedDurationMs: duration,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.sessions.save(completed)
    await this.refreshTaskActualMinutes(session.taskId)
    return completed
  }

  private async settlePreviousDayTimers(): Promise<void> {
    const today = todayLocalDate()
    const stale = (await this.sessions.listOpen()).filter(
      (session) => !isTimerSessionOnDate(session, today),
    )
    if (stale.length === 0) return
    const timestamp = now()
    await this.unitOfWork.runInTransaction(async () => {
      for (const session of stale) {
        await this.completeSession(session, timestamp)
      }
    })
  }

  private async getTodayOpenSession(taskId: string): Promise<TimerSession | undefined> {
    const today = todayLocalDate()
    const open = (await this.sessions.listByTask(taskId)).filter(
      (session) =>
        (session.status === 'running' || session.status === 'paused') &&
        isTimerSessionOnDate(session, today),
    )
    return open.sort((left, right) => right.updatedAt - left.updatedAt)[0]
  }

  private async hideSession(session: TimerSession, timestamp: number): Promise<TimerSession> {
    const paused =
      session.status === 'running' ? await this.pauseSession(session, timestamp) : session
    const hidden: TimerSession = {
      ...paused,
      hiddenAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.sessions.save(hidden)
    await this.refreshTaskActualMinutes(session.taskId)
    return hidden
  }

  private async getTodayVisibleSession(): Promise<TimerSession | undefined> {
    const today = todayLocalDate()
    const open = (await this.sessions.listOpen())
      .filter((session) => isTimerSessionOnDate(session, today))
      .sort((left, right) => right.updatedAt - left.updatedAt)
    const running = open.find((session) => session.status === 'running')
    if (running) return running
    const latest = open[0]
    if (latest?.status === 'paused' && latest.hiddenAt === undefined) {
      return latest
    }
    return undefined
  }

  private async requireRunning(): Promise<TimerSession> {
    const today = todayLocalDate()
    const session = (await this.sessions.listOpen()).find(
      (item) => item.status === 'running' && isTimerSessionOnDate(item, today),
    )
    if (!session) throw new ValidationError('Only a running timer can be paused.')
    return session
  }

  private async requireTask(taskId: string) {
    const task = await this.tasks.getById(taskId)
    if (!task) throw new NotFoundError('Task', taskId)
    return task
  }
}

function dateAtNoon(value: string): number {
  const { year, month, day } = parseCalendarDate(value)
  return new Date(year, month - 1, day, 12, 0, 0).getTime()
}
