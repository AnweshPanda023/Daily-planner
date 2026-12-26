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

  async getActive(): Promise<TimerSession | undefined> {
    const sessions = withoutDeleted(await this.db.timerSessions.toArray())
    return sessions.find(isActiveTimer)
  }

  async save(session: TimerSession): Promise<void> {
    await this.db.timerSessions.put(session)
  }
}
