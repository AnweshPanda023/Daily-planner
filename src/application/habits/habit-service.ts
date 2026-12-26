import type { Habit, HabitDraft } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { HabitLogRepository } from '@/domain/repositories/habit-log-repository'
import type { HabitRepository } from '@/domain/repositories/habit-repository'
import { calculateHabitStreak } from '@/domain/services/streaks'
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '@/shared/errors/AppError'
import { createId } from '@/shared/utils/id'
import { now } from '@/shared/utils/time'

export interface HabitWithStats {
  habit: Habit
  streak: number
  completedToday: boolean
  history: HabitLog[]
}

export class HabitService {
  private readonly habits: HabitRepository
  private readonly logs: HabitLogRepository

  constructor(habits: HabitRepository, logs: HabitLogRepository) {
    this.habits = habits
    this.logs = logs
  }

  async listActive(): Promise<Habit[]> {
    return (await this.habits.list())
      .filter((habit) => habit.archivedAt === undefined)
      .sort((left, right) => left.name.localeCompare(right.name))
  }

  async getById(id: string): Promise<Habit> {
    const habit = await this.habits.getById(id)
    if (!habit) throw new NotFoundError('Habit', id)
    return habit
  }

  async create(draft: HabitDraft): Promise<Habit> {
    const name = draft.name.trim()
    if (!name) throw new ValidationError('Habit name is required.')
    const targetDays = draft.frequency === 'daily' ? 1 : draft.targetDays
    if (targetDays < 1 || targetDays > 7) {
      throw new ValidationError('Weekly habits need a target between 1 and 7.')
    }

    const timestamp = now()
    const habit: Habit = {
      id: createId(),
      name,
      description: draft.description?.trim() || undefined,
      frequency: draft.frequency,
      targetDays,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }
    await this.habits.save(habit)
    return habit
  }

  async update(id: string, draft: HabitDraft): Promise<Habit> {
    const existing = await this.getById(id)
    const name = draft.name.trim()
    if (!name) throw new ValidationError('Habit name is required.')
    const targetDays = draft.frequency === 'daily' ? 1 : draft.targetDays
    if (targetDays < 1 || targetDays > 7) {
      throw new ValidationError('Weekly habits need a target between 1 and 7.')
    }
    const updated: Habit = {
      ...existing,
      name,
      description: draft.description?.trim() || undefined,
      frequency: draft.frequency,
      targetDays,
      updatedAt: now(),
      syncStatus: 'pending',
    }
    await this.habits.save(updated)
    return updated
  }

  async archive(id: string): Promise<void> {
    const existing = await this.getById(id)
    const timestamp = now()
    await this.habits.save({
      ...existing,
      archivedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    })
  }

  async complete(habitId: string, date: string): Promise<HabitLog> {
    await this.getById(habitId)
    const existing = await this.logs.getByHabitAndDate(habitId, date)
    if (existing?.completed) {
      throw new ConflictError('This habit is already completed for that date.')
    }

    const timestamp = now()
    const log: HabitLog = existing
      ? {
          ...existing,
          completed: true,
          updatedAt: timestamp,
          syncStatus: 'pending',
        }
      : {
          id: createId(),
          habitId,
          date,
          completed: true,
          createdAt: timestamp,
          updatedAt: timestamp,
          syncStatus: 'local',
        }

    await this.logs.save(log)
    return log
  }

  async uncomplete(habitId: string, date: string): Promise<void> {
    const existing = await this.logs.getByHabitAndDate(habitId, date)
    if (!existing) return
    await this.logs.save({
      ...existing,
      completed: false,
      updatedAt: now(),
      syncStatus: 'pending',
    })
  }

  async getStats(habitId: string, today: string): Promise<HabitWithStats> {
    const habit = await this.getById(habitId)
    const history = (await this.logs.listByHabit(habitId)).sort((left, right) =>
      right.date.localeCompare(left.date),
    )
    return {
      habit,
      history,
      streak: calculateHabitStreak(habit, history, today),
      completedToday: history.some((log) => log.date === today && log.completed),
    }
  }

  async listWithStats(today: string): Promise<HabitWithStats[]> {
    const habits = await this.listActive()
    return Promise.all(habits.map((habit) => this.getStats(habit.id, today)))
  }
}
