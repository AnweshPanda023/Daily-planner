import { AnalyticsService } from '@/application/analytics/analytics-service'
import { CategoryService } from '@/application/categories/category-service'
import { BackupService } from '@/application/data/backup-service'
import { DashboardService } from '@/application/dashboard/dashboard-service'
import { HabitService } from '@/application/habits/habit-service'
import { NoteService } from '@/application/notes/note-service'
import { RecurrenceService } from '@/application/recurrence/recurrence-service'
import { TaskService } from '@/application/tasks/task-service'
import { TimerService } from '@/application/timer/timer-service'
import { openDatabase } from '@/infrastructure/database/initialize'
import { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { DATABASE_NAME } from '@/infrastructure/database/schema'
import { DexieCategoryRepository } from '@/infrastructure/repositories/dexie-category-repository'
import { DexieHabitLogRepository } from '@/infrastructure/repositories/dexie-habit-log-repository'
import { DexieHabitRepository } from '@/infrastructure/repositories/dexie-habit-repository'
import { DexieNoteRepository } from '@/infrastructure/repositories/dexie-note-repository'
import { DexieRecurringSeriesRepository } from '@/infrastructure/repositories/dexie-recurring-series-repository'
import { DexieSubtaskRepository } from '@/infrastructure/repositories/dexie-subtask-repository'
import { DexieTaskRepository } from '@/infrastructure/repositories/dexie-task-repository'
import { DexieTimerSessionRepository } from '@/infrastructure/repositories/dexie-timer-session-repository'
import { DexieUnitOfWork } from '@/infrastructure/repositories/dexie-unit-of-work'

export interface AppServices {
  tasks: TaskService
  categories: CategoryService
  habits: HabitService
  notes: NoteService
  dashboard: DashboardService
  analytics: AnalyticsService
  backup: BackupService
  recurrence: RecurrenceService
  timer: TimerService
}

let servicesPromise: Promise<AppServices> | null = null
let activeDatabase: MomentumDatabase | null = null
let activeServices: AppServices | null = null

export async function createAppServices(
  databaseName = DATABASE_NAME,
): Promise<AppServices> {
  const db = await openDatabase(new MomentumDatabase(databaseName))
  const tasks = new DexieTaskRepository(db)
  const categories = new DexieCategoryRepository(db)
  const habits = new DexieHabitRepository(db)
  const habitLogs = new DexieHabitLogRepository(db)
  const notes = new DexieNoteRepository(db)
  const subtasks = new DexieSubtaskRepository(db)
  const series = new DexieRecurringSeriesRepository(db)
  const sessions = new DexieTimerSessionRepository(db)
  const unitOfWork = new DexieUnitOfWork(db)

  const categoryService = new CategoryService(categories)
  await categoryService.seedDefaultsIfEmpty()

  const recurrence = new RecurrenceService(series, tasks, subtasks, unitOfWork)
  await recurrence.generateDueOccurrences()

  activeDatabase = db

  return {
    tasks: new TaskService(tasks, subtasks, unitOfWork, recurrence),
    categories: categoryService,
    habits: new HabitService(habits, habitLogs),
    notes: new NoteService(notes),
    dashboard: new DashboardService(tasks, habits, habitLogs, recurrence),
    analytics: new AnalyticsService(
      tasks,
      habits,
      habitLogs,
      sessions,
      categories,
      recurrence,
    ),
    backup: new BackupService(unitOfWork),
    recurrence,
    timer: new TimerService(sessions, tasks, unitOfWork),
  }
}

export function getAppServices(): Promise<AppServices> {
  if (!servicesPromise) {
    servicesPromise = createAppServices().then((services) => {
      activeServices = services
      return services
    })
  }
  return servicesPromise
}

export function peekAppServices(): AppServices | null {
  return activeServices
}

export async function resetAppServices(): Promise<void> {
  if (activeDatabase) {
    activeDatabase.close()
    await MomentumDatabase.delete(DATABASE_NAME)
  }
  activeDatabase = null
  activeServices = null
  servicesPromise = null
}
