import type { ManualTimeDraft, TimerSession } from '@/domain/entities/timer-session'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import type { TimerSessionRepository } from '@/domain/repositories/timer-session-repository'
import type { UnitOfWork } from '@/domain/repositories/unit-of-work'
import {
  assertValidDuration,
  elapsedDurationMs,
  minutesFromMs,
  sumCompletedDurationMs,
} from '@/domain/services/timer'
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '@/shared/errors/AppError'
import { parseCalendarDate } from '@/shared/utils/calendar-date'
import { toLocalDateString } from '@/shared/utils/date'
import { createId } from '@/shared/utils/id'
import { now } from '@/shared/utils/time'

export interface ActiveTimerView {
  session: TimerSession
  taskTitle: string
  elapsedMs: number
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
    const session = await this.sessions.getActive()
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
    const sessions = (await this.sessions.list())
      .filter((session) => session.status === 'completed')
      .sort(
        (left, right) =>
          (right.stoppedAt ?? right.startedAt) - (left.stoppedAt ?? left.startedAt),
      )
    const todayFocusMs = sessions
      .filter((session) => {
        const stamp = session.stoppedAt ?? session.startedAt
        return toLocalDateString(new Date(stamp)) === today
      })
      .reduce((total, session) => total + Math.max(0, session.accumulatedDurationMs), 0)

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
    return (await this.sessions.listByTask(taskId))
      .filter((session) => session.status === 'completed')
      .sort((left, right) => (right.stoppedAt ?? right.startedAt) - (left.stoppedAt ?? left.startedAt))
  }

  async start(taskId: string): Promise<TimerSession> {
    const task = await this.requireTask(taskId)
    const active = await this.sessions.getActive()
    if (active) {
      throw new ConflictError(
        active.taskId === taskId
          ? 'A timer is already active for this task.'
          : 'Another timer is already active. Stop it before starting a new one.',
      )
    }

    const timestamp = now()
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
  }

  async pause(): Promise<TimerSession> {
    const session = await this.requireActive()
    if (session.status !== 'running') {
      throw new ValidationError('Only a running timer can be paused.')
    }
    const timestamp = now()
    const updated: TimerSession = {
      ...session,
      status: 'paused',
      pausedAt: timestamp,
      accumulatedDurationMs: assertValidDuration(elapsedDurationMs(session, timestamp)),
      lastResumedAt: undefined,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.sessions.save(updated)
    return updated
  }

  async resume(): Promise<TimerSession> {
    const session = await this.requireActive()
    if (session.status !== 'paused') {
      throw new ValidationError('Only a paused timer can be resumed.')
    }
    const timestamp = now()
    const updated: TimerSession = {
      ...session,
      status: 'running',
      resumedAt: timestamp,
      lastResumedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.sessions.save(updated)
    return updated
  }

  async stop(): Promise<TimerSession> {
    const session = await this.requireActive()
    const timestamp = now()
    const duration = assertValidDuration(elapsedDurationMs(session, timestamp))

    return this.unitOfWork.runInTransaction(async () => {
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
    })
  }

  async stopIfOrphaned(): Promise<TimerSession | undefined> {
    const session = await this.sessions.getActive()
    if (!session) return undefined
    const task = await this.tasks.getById(session.taskId)
    if (task) return undefined
    return this.stop()
  }

  async reset(): Promise<void> {
    const session = await this.requireActive()
    const timestamp = now()
    await this.sessions.save({
      ...session,
      deletedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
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
      actualMinutes: minutesFromMs(sumCompletedDurationMs(sessions)),
      updatedAt: now(),
      syncStatus: 'pending',
    })
  }

  private async requireActive(): Promise<TimerSession> {
    const session = await this.sessions.getActive()
    if (!session) throw new NotFoundError('Active timer', 'current')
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
