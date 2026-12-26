import { describe, expect, it } from 'vitest'
import type { Task } from '@/domain/entities/task'
import { filterAndSortTasks } from '@/domain/services/task-query'

function task(overrides: Partial<Task>): Task {
  return {
    id: overrides.id ?? '1',
    title: overrides.title ?? 'Task',
    priority: overrides.priority ?? 'medium',
    status: overrides.status ?? 'pending',
    createdAt: 1,
    updatedAt: 1,
    syncStatus: 'local',
    ...overrides,
  }
}

describe('filterAndSortTasks', () => {
  const tasks = [
    task({ id: '1', title: 'Alpha plan', priority: 'low', status: 'pending' }),
    task({
      id: '2',
      title: 'Beta ship',
      description: 'release notes',
      priority: 'high',
      status: 'completed',
      dueDate: '2026-12-27T10:00:00.000Z',
    }),
    task({
      id: '3',
      title: 'Deleted',
      priority: 'high',
      deletedAt: 10,
    }),
  ]

  it('filters by status, priority, and search while hiding deleted tasks', () => {
    expect(filterAndSortTasks(tasks, { status: 'pending' })).toHaveLength(1)
    expect(filterAndSortTasks(tasks, { priority: 'high' })[0]?.title).toBe('Beta ship')
    expect(filterAndSortTasks(tasks, { search: 'release' })[0]?.id).toBe('2')
  })
})
