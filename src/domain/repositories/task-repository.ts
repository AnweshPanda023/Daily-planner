import type { Task } from '@/domain/entities/task'

export interface TaskRepository {
  getById(id: string): Promise<Task | undefined>
  list(): Promise<Task[]>
  save(task: Task): Promise<void>
  saveMany(tasks: Task[]): Promise<void>
}
