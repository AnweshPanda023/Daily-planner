import type { Subtask } from '@/domain/entities/subtask'

export interface SubtaskRepository {
  getById(id: string): Promise<Subtask | undefined>
  list(): Promise<Subtask[]>
  listByTask(taskId: string): Promise<Subtask[]>
  save(subtask: Subtask): Promise<void>
  saveMany(subtasks: Subtask[]): Promise<void>
}
