import type { Habit } from '@/domain/entities/habit'

export interface HabitRepository {
  getById(id: string): Promise<Habit | undefined>
  list(): Promise<Habit[]>
  save(habit: Habit): Promise<void>
  saveMany(habits: Habit[]): Promise<void>
}
