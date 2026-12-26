import type { TimerSession } from '@/domain/entities/timer-session'

export interface TimerSessionRepository {
  getById(id: string): Promise<TimerSession | undefined>
  list(): Promise<TimerSession[]>
  listByTask(taskId: string): Promise<TimerSession[]>
  listOpen(): Promise<TimerSession[]>
  getOpenByTask(taskId: string): Promise<TimerSession | undefined>
  getActive(): Promise<TimerSession | undefined>
  save(session: TimerSession): Promise<void>
}
