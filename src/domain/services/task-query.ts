import type { Task } from '@/domain/entities/task'
import { PRIORITY_RANK, type TaskPriority } from '@/domain/value-objects/priority'
import type { TaskStatus } from '@/domain/value-objects/task-status'

export interface TaskQuery {
  status?: TaskStatus | 'all'
  categoryId?: string | 'all'
  priority?: TaskPriority | 'all'
  search?: string
  sortBy?: 'dueDate' | 'priority'
  sortDirection?: 'asc' | 'desc'
}

export function isVisibleTask(task: Task): boolean {
  return task.deletedAt === undefined
}

export function filterAndSortTasks(tasks: Task[], query: TaskQuery = {}): Task[] {
  const search = query.search?.trim().toLowerCase() ?? ''
  const filtered = tasks.filter((task) => {
    if (!isVisibleTask(task)) return false
    if (query.status && query.status !== 'all' && task.status !== query.status) {
      return false
    }
    if (query.status === 'pending' && task.skippedAt !== undefined) {
      return false
    }
    if (
      query.categoryId &&
      query.categoryId !== 'all' &&
      task.categoryId !== query.categoryId
    ) {
      return false
    }
    if (query.priority && query.priority !== 'all' && task.priority !== query.priority) {
      return false
    }
    if (!search) return true
    const haystack = `${task.title} ${task.description ?? ''}`.toLowerCase()
    return haystack.includes(search)
  })

  const direction = query.sortDirection === 'asc' ? 1 : -1
  const sortBy = query.sortBy ?? 'dueDate'

  return [...filtered].sort((left, right) => {
    if (sortBy === 'priority') {
      return (PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority]) * direction
    }

    if (!left.dueDate && !right.dueDate) {
      const leftDate = left.scheduledDate ?? left.occurrenceDate ?? ''
      const rightDate = right.scheduledDate ?? right.occurrenceDate ?? ''
      if (leftDate && rightDate && leftDate !== rightDate) {
        return leftDate.localeCompare(rightDate)
      }
      return right.updatedAt - left.updatedAt
    }
    if (!left.dueDate) return 1
    if (!right.dueDate) return -1
    return left.dueDate.localeCompare(right.dueDate) * (query.sortDirection === 'desc' ? -1 : 1)
  })
}
