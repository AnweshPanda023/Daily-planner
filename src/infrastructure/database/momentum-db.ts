import Dexie, { type EntityTable } from 'dexie'
import type { Category } from '@/domain/entities/category'
import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { Note } from '@/domain/entities/note'
import type { RecurringSeries } from '@/domain/entities/recurring-series'
import type { Subtask } from '@/domain/entities/subtask'
import type { Task } from '@/domain/entities/task'
import type { TimerSession } from '@/domain/entities/timer-session'
import {
  DATABASE_NAME,
  STORE_SCHEMA_V1,
  STORE_SCHEMA_V2,
  STORE_SCHEMA_V3,
} from '@/infrastructure/database/schema'

export class MomentumDatabase extends Dexie {
  tasks!: EntityTable<Task, 'id'>
  categories!: EntityTable<Category, 'id'>
  habits!: EntityTable<Habit, 'id'>
  habitLogs!: EntityTable<HabitLog, 'id'>
  notes!: EntityTable<Note, 'id'>
  subtasks!: EntityTable<Subtask, 'id'>
  recurringSeries!: EntityTable<RecurringSeries, 'id'>
  timerSessions!: EntityTable<TimerSession, 'id'>

  constructor(name = DATABASE_NAME) {
    super(name)

    this.version(1).stores(STORE_SCHEMA_V1)

    this.version(2)
      .stores(STORE_SCHEMA_V2)
      .upgrade(async (transaction) => {
        const tables = [
          'tasks',
          'categories',
          'habits',
          'habitLogs',
          'notes',
          'subtasks',
        ] as const

        for (const tableName of tables) {
          await transaction
            .table(tableName)
            .toCollection()
            .modify((record: { syncStatus?: string }) => {
              record.syncStatus ??= 'local'
            })
        }
      })

    this.version(3).stores(STORE_SCHEMA_V3)
  }
}
