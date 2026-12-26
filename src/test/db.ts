import { createId } from '@/shared/utils/id'
import { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { DexieCategoryRepository } from '@/infrastructure/repositories/dexie-category-repository'
import { DexieHabitLogRepository } from '@/infrastructure/repositories/dexie-habit-log-repository'
import { DexieHabitRepository } from '@/infrastructure/repositories/dexie-habit-repository'
import { DexieNoteRepository } from '@/infrastructure/repositories/dexie-note-repository'
import { DexieRecurringSeriesRepository } from '@/infrastructure/repositories/dexie-recurring-series-repository'
import { DexieSubtaskRepository } from '@/infrastructure/repositories/dexie-subtask-repository'
import { DexieTaskRepository } from '@/infrastructure/repositories/dexie-task-repository'
import { DexieTimerSessionRepository } from '@/infrastructure/repositories/dexie-timer-session-repository'
import { DexieUnitOfWork } from '@/infrastructure/repositories/dexie-unit-of-work'

export async function createTestDatabase() {
  const db = new MomentumDatabase(`momentum-test-${createId()}`)
  await db.open()
  return {
    db,
    tasks: new DexieTaskRepository(db),
    categories: new DexieCategoryRepository(db),
    habits: new DexieHabitRepository(db),
    habitLogs: new DexieHabitLogRepository(db),
    notes: new DexieNoteRepository(db),
    subtasks: new DexieSubtaskRepository(db),
    series: new DexieRecurringSeriesRepository(db),
    sessions: new DexieTimerSessionRepository(db),
    unitOfWork: new DexieUnitOfWork(db),
    async close() {
      db.close()
      await MomentumDatabase.delete(db.name)
    },
  }
}
