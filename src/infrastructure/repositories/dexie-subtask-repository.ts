import type { Subtask } from '@/domain/entities/subtask'
import type { SubtaskRepository } from '@/domain/repositories/subtask-repository'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieSubtaskRepository implements SubtaskRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<Subtask | undefined> {
    const subtask = await this.db.subtasks.get(id)
    if (!subtask || subtask.deletedAt !== undefined) return undefined
    return subtask
  }

  async list(): Promise<Subtask[]> {
    return withoutDeleted(await this.db.subtasks.toArray())
  }

  async listByTask(taskId: string): Promise<Subtask[]> {
    const records = await this.db.subtasks.where('taskId').equals(taskId).toArray()
    return withoutDeleted(records).sort((left, right) => left.createdAt - right.createdAt)
  }

  async save(subtask: Subtask): Promise<void> {
    await this.db.subtasks.put(subtask)
  }

  async saveMany(subtasks: Subtask[]): Promise<void> {
    await this.db.subtasks.bulkPut(subtasks)
  }
}
