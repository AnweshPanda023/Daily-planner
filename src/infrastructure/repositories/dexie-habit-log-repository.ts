import type { HabitLog } from '@/domain/entities/habit-log'
import type { HabitLogRepository } from '@/domain/repositories/habit-log-repository'
import { ConflictError } from '@/shared/errors/AppError'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { isUniqueConstraintError } from '@/infrastructure/repositories/dexie-helpers'

export class DexieHabitLogRepository implements HabitLogRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<HabitLog | undefined> {
    return this.db.habitLogs.get(id)
  }

  async getByHabitAndDate(
    habitId: string,
    date: string,
  ): Promise<HabitLog | undefined> {
    return this.db.habitLogs.where('[habitId+date]').equals([habitId, date]).first()
  }

  async list(): Promise<HabitLog[]> {
    return this.db.habitLogs.toArray()
  }

  async listByHabit(habitId: string): Promise<HabitLog[]> {
    return this.db.habitLogs.where('habitId').equals(habitId).toArray()
  }

  async save(log: HabitLog): Promise<void> {
    try {
      await this.db.habitLogs.put(log)
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError('A log already exists for this habit and date.')
      }
      throw error
    }
  }

  async saveMany(logs: HabitLog[]): Promise<void> {
    await this.db.habitLogs.bulkPut(logs)
  }
}
