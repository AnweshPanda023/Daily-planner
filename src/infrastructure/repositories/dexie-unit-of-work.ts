import type { Category } from '@/domain/entities/category'
import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { Note } from '@/domain/entities/note'
import type { RecurringSeries } from '@/domain/entities/recurring-series'
import type { Subtask } from '@/domain/entities/subtask'
import type { Task } from '@/domain/entities/task'
import type { TimerSession } from '@/domain/entities/timer-session'
import type {
  BackupSnapshot,
  UnitOfWork,
} from '@/domain/repositories/unit-of-work'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'

export class DexieUnitOfWork implements UnitOfWork {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    return this.db.transaction(
      'rw',
      [
        this.db.tasks,
        this.db.categories,
        this.db.habits,
        this.db.habitLogs,
        this.db.notes,
        this.db.subtasks,
        this.db.recurringSeries,
        this.db.timerSessions,
      ],
      work,
    )
  }

  async exportAll(): Promise<BackupSnapshot> {
    const [
      tasks,
      categories,
      habits,
      habitLogs,
      notes,
      subtasks,
      recurringSeries,
      timerSessions,
    ] = await Promise.all([
      this.db.tasks.toArray(),
      this.db.categories.toArray(),
      this.db.habits.toArray(),
      this.db.habitLogs.toArray(),
      this.db.notes.toArray(),
      this.db.subtasks.toArray(),
      this.db.recurringSeries.toArray(),
      this.db.timerSessions.toArray(),
    ])

    return {
      tasks,
      categories,
      habits,
      habitLogs,
      notes,
      subtasks,
      recurringSeries,
      timerSessions,
    }
  }

  async replaceAll(snapshot: BackupSnapshot): Promise<void> {
    await this.runInTransaction(async () => {
      await Promise.all([
        this.db.tasks.clear(),
        this.db.categories.clear(),
        this.db.habits.clear(),
        this.db.habitLogs.clear(),
        this.db.notes.clear(),
        this.db.subtasks.clear(),
        this.db.recurringSeries.clear(),
        this.db.timerSessions.clear(),
      ])

      await Promise.all([
        this.db.tasks.bulkPut(snapshot.tasks as Task[]),
        this.db.categories.bulkPut(snapshot.categories as Category[]),
        this.db.habits.bulkPut(snapshot.habits as Habit[]),
        this.db.habitLogs.bulkPut(snapshot.habitLogs as HabitLog[]),
        this.db.notes.bulkPut(snapshot.notes as Note[]),
        this.db.subtasks.bulkPut(snapshot.subtasks as Subtask[]),
        this.db.recurringSeries.bulkPut(
          (snapshot.recurringSeries ?? []) as RecurringSeries[],
        ),
        this.db.timerSessions.bulkPut(
          (snapshot.timerSessions ?? []) as TimerSession[],
        ),
      ])
    })
  }
}
