import type { Task } from '@/domain/entities/task'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieTaskRepository implements TaskRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<Task | undefined> {
    const task = await this.db.tasks.get(id)
    if (!task || task.deletedAt !== undefined) return undefined
    return task
  }

  async getByIdIncludingDeleted(id: string): Promise<Task | undefined> {
    return this.db.tasks.get(id)
  }

  async getBySeriesAndDate(
    seriesId: string,
    occurrenceDate: string,
  ): Promise<Task | undefined> {
    return this.db.tasks
      .where('[seriesId+occurrenceDate]')
      .equals([seriesId, occurrenceDate])
      .first()
  }

  async list(): Promise<Task[]> {
    return withoutDeleted(await this.db.tasks.toArray())
  }

  async listBySeries(seriesId: string): Promise<Task[]> {
    return withoutDeleted(await this.db.tasks.where('seriesId').equals(seriesId).toArray())
  }

  async listBySeriesIncludingDeleted(seriesId: string): Promise<Task[]> {
    return this.db.tasks.where('seriesId').equals(seriesId).toArray()
  }

  async save(task: Task): Promise<void> {
    await this.db.tasks.put(task)
  }

  async saveMany(tasks: Task[]): Promise<void> {
    await this.db.tasks.bulkPut(tasks)
  }
}
