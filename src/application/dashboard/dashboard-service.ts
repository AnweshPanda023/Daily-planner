import type { RecurrenceService } from '@/application/recurrence/recurrence-service'
import type { HabitLogRepository } from '@/domain/repositories/habit-log-repository'
import type { HabitRepository } from '@/domain/repositories/habit-repository'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import {
  calculateDashboardMetrics,
  type DashboardMetrics,
} from '@/domain/services/progress'

export class DashboardService {
  private readonly tasks: TaskRepository
  private readonly habits: HabitRepository
  private readonly logs: HabitLogRepository
  private readonly recurrence?: RecurrenceService

  constructor(
    tasks: TaskRepository,
    habits: HabitRepository,
    logs: HabitLogRepository,
    recurrence?: RecurrenceService,
  ) {
    this.tasks = tasks
    this.habits = habits
    this.logs = logs
    this.recurrence = recurrence
  }

  async getMetrics(today: string): Promise<DashboardMetrics> {
    await this.recurrence?.generateDueOccurrences()
    const [tasks, habits, logs] = await Promise.all([
      this.tasks.list(),
      this.habits.list(),
      this.logs.list(),
    ])
    return calculateDashboardMetrics(tasks, habits, logs, today)
  }
}
