import { describe, expect, it } from 'vitest'
import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { Task } from '@/domain/entities/task'
import { calculateDashboardMetrics } from '@/domain/services/progress'

function task(overrides: Partial<Task>): Task {
  return {
    id: overrides.id ?? 'task-1',
    title: overrides.title ?? 'Task',
    priority: overrides.priority ?? 'medium',
    status: overrides.status ?? 'pending',
    createdAt: 1,
    updatedAt: 1,
    syncStatus: 'local',
    ...overrides,
  }
}

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: overrides.id ?? 'habit-1',
    name: overrides.name ?? 'Read',
    frequency: overrides.frequency ?? 'daily',
    targetDays: overrides.targetDays ?? 1,
    createdAt: 1,
    updatedAt: 1,
    syncStatus: 'local',
    ...overrides,
  }
}

describe('calculateDashboardMetrics', () => {
  it('computes today totals and completion from scheduled tasks', () => {
    const metrics = calculateDashboardMetrics(
      [
        task({
          id: '1',
          title: 'Today high',
          priority: 'high',
          scheduledDate: '2026-12-26',
        }),
        task({
          id: '2',
          title: 'Today done',
          status: 'completed',
          scheduledDate: '2026-12-26',
          completedAt: 10,
        }),
        task({
          id: '3',
          title: 'Later',
          dueDate: new Date(2026, 11, 30, 9, 0, 0).toISOString(),
        }),
      ],
      [habit()],
      [],
      '2026-12-26',
    )

    expect(metrics.todayTotal).toBe(2)
    expect(metrics.todayCompleted).toBe(1)
    expect(metrics.todayPending).toBe(1)
    expect(metrics.completionPercent).toBe(50)
    expect(metrics.priorityTasks.map((item) => item.id)).toEqual(['1'])
    expect(metrics.upcomingDeadlines.map((item) => item.id)).toEqual(['3'])
    expect(metrics.habitsTotal).toBe(1)
    expect(metrics.habitsCompleted).toBe(0)
  })

  it('counts completed habits for today and ignores archived habits', () => {
    const log: HabitLog = {
      id: 'log-1',
      habitId: 'habit-1',
      date: '2026-12-26',
      completed: true,
      createdAt: 1,
      updatedAt: 1,
      syncStatus: 'local',
    }

    const metrics = calculateDashboardMetrics(
      [],
      [habit(), habit({ id: 'habit-2', name: 'Walk', archivedAt: 5 })],
      [log],
      '2026-12-26',
    )

    expect(metrics.habitsTotal).toBe(1)
    expect(metrics.habitsCompleted).toBe(1)
  })
})
