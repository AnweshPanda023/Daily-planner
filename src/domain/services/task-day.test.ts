import { describe, expect, it } from 'vitest'
import type { Task } from '@/domain/entities/task'
import {
  isOverdueForToday,
  isTaskOnDate,
  isUnscheduledTask,
} from '@/domain/services/task-day'

function task(overrides: Partial<Task>): Task {
  return {
    id: 't1',
    title: 'Task',
    priority: 'medium',
    status: 'pending',
    createdAt: 1,
    updatedAt: 1,
    syncStatus: 'local',
    ...overrides,
  }
}

describe('task-day helpers', () => {
  it('matches scheduled, occurrence, and due dates', () => {
    expect(isTaskOnDate(task({ scheduledDate: '2026-12-26' }), '2026-12-26')).toBe(true)
    expect(isTaskOnDate(task({ occurrenceDate: '2026-12-27' }), '2026-12-26')).toBe(false)
    expect(
      isTaskOnDate(
        task({ dueDate: new Date(2026, 11, 26, 18, 0, 0).toISOString() }),
        '2026-12-26',
      ),
    ).toBe(true)
  })

  it('treats undated tasks as unscheduled and past scheduled work as overdue', () => {
    expect(isUnscheduledTask(task({}))).toBe(true)
    expect(
      isOverdueForToday(task({ scheduledDate: '2026-12-20' }), '2026-12-26'),
    ).toBe(true)
  })
})
