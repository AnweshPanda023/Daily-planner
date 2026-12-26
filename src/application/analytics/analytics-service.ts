import type { HabitLogRepository } from '@/domain/repositories/habit-log-repository'
import type { HabitRepository } from '@/domain/repositories/habit-repository'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import {
  buildAnalytics,
  type AnalyticsSnapshot,
} from '@/domain/services/analytics'

export class AnalyticsService {
  private readonly tasks: TaskRepository
  private readonly habits: HabitRepository
  private readonly logs: HabitLogRepository

  constructor(
    tasks: TaskRepository,
    habits: HabitRepository,
    logs: HabitLogRepository,
  ) {
    this.tasks = tasks
    this.habits = habits
    this.logs = logs
  }

  async getSnapshot(today: string): Promise<AnalyticsSnapshot> {
    const [tasks, habits, logs] = await Promise.all([
      this.tasks.list(),
      this.habits.list(),
      this.logs.list(),
    ])
    return buildAnalytics(tasks, habits, logs, today)
  }
}
