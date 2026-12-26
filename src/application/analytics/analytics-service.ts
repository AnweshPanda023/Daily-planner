import type { RecurrenceService } from '@/application/recurrence/recurrence-service'
import type { CategoryRepository } from '@/domain/repositories/category-repository'
import type { HabitLogRepository } from '@/domain/repositories/habit-log-repository'
import type { HabitRepository } from '@/domain/repositories/habit-repository'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import type { TimerSessionRepository } from '@/domain/repositories/timer-session-repository'
import {
  buildAnalytics,
  type AnalyticsSnapshot,
} from '@/domain/services/analytics'

export class AnalyticsService {
  private readonly tasks: TaskRepository
  private readonly habits: HabitRepository
  private readonly logs: HabitLogRepository
  private readonly sessions?: TimerSessionRepository
  private readonly categories?: CategoryRepository
  private readonly recurrence?: RecurrenceService

  constructor(
    tasks: TaskRepository,
    habits: HabitRepository,
    logs: HabitLogRepository,
    sessions?: TimerSessionRepository,
    categories?: CategoryRepository,
    recurrence?: RecurrenceService,
  ) {
    this.tasks = tasks
    this.habits = habits
    this.logs = logs
    this.sessions = sessions
    this.categories = categories
    this.recurrence = recurrence
  }

  async getSnapshot(today: string): Promise<AnalyticsSnapshot> {
    await this.recurrence?.generateDueOccurrences()
    const [tasks, habits, logs, sessions, categories] = await Promise.all([
      this.tasks.list(),
      this.habits.list(),
      this.logs.list(),
      this.sessions?.list() ?? Promise.resolve([]),
      this.categories?.list() ?? Promise.resolve([]),
    ])
    return buildAnalytics(tasks, habits, logs, today, sessions, categories)
  }
}
