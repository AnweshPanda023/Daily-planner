import type { HabitLog } from '@/domain/entities/habit-log'

export interface HabitLogRepository {
  getById(id: string): Promise<HabitLog | undefined>
  getByHabitAndDate(habitId: string, date: string): Promise<HabitLog | undefined>
  list(): Promise<HabitLog[]>
  listByHabit(habitId: string): Promise<HabitLog[]>
  save(log: HabitLog): Promise<void>
  saveMany(logs: HabitLog[]): Promise<void>
}
