import type { Habit } from '@/domain/entities/habit'
import type { HabitRepository } from '@/domain/repositories/habit-repository'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieHabitRepository implements HabitRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<Habit | undefined> {
    const habit = await this.db.habits.get(id)
    if (!habit || habit.deletedAt !== undefined) return undefined
    return habit
  }

  async list(): Promise<Habit[]> {
    return withoutDeleted(await this.db.habits.toArray())
  }

  async save(habit: Habit): Promise<void> {
    await this.db.habits.put(habit)
  }

  async saveMany(habits: Habit[]): Promise<void> {
    await this.db.habits.bulkPut(habits)
  }
}
