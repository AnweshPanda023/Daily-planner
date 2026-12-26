import type { Task } from '@/domain/entities/task'

export interface TaskRepository {
  getById(id: string): Promise<Task | undefined>
  getByIdIncludingDeleted(id: string): Promise<Task | undefined>
  getBySeriesAndDate(seriesId: string, occurrenceDate: string): Promise<Task | undefined>
  list(): Promise<Task[]>
  listBySeries(seriesId: string): Promise<Task[]>
  listBySeriesIncludingDeleted(seriesId: string): Promise<Task[]>
  save(task: Task): Promise<void>
  saveMany(tasks: Task[]): Promise<void>
}
