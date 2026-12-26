import type { TimerSession } from '@/domain/entities/timer-session'
import type { TimerSessionRepository } from '@/domain/repositories/timer-session-repository'
import { isActiveTimer } from '@/domain/services/timer'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieTimerSessionRepository implements TimerSessionRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<TimerSession | undefined> {
    const session = await this.db.timerSessions.get(id)
    if (!session || session.deletedAt !== undefined) return undefined
    return session
  }

  async list(): Promise<TimerSession[]> {
    return withoutDeleted(await this.db.timerSessions.toArray())
  }

  async listByTask(taskId: string): Promise<TimerSession[]> {
    return withoutDeleted(
      await this.db.timerSessions.where('taskId').equals(taskId).toArray(),
    )
  }

  async listOpen(): Promise<TimerSession[]> {
    return withoutDeleted(await this.db.timerSessions.toArray()).filter(isActiveTimer)
  }

  async getOpenByTask(taskId: string): Promise<TimerSession | undefined> {
    const open = (await this.listByTask(taskId)).filter(isActiveTimer)
    return open.sort((left, right) => right.updatedAt - left.updatedAt)[0]
  }

  async getActive(): Promise<TimerSession | undefined> {
    const open = await this.listOpen()
    return (
      open.find((session) => session.status === 'running') ??
      open.sort((left, right) => right.updatedAt - left.updatedAt)[0]
    )
  }

  async save(session: TimerSession): Promise<void> {
    await this.db.timerSessions.put(session)
  }
}
