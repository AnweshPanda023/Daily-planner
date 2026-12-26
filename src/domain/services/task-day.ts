import type { Task } from '@/domain/entities/task'
import { isTaskOverdue } from '@/domain/services/progress'
import { isVisibleTask } from '@/domain/services/task-query'
import { localDateFromIso } from '@/shared/utils/date'
import { toLocalDateString } from '@/shared/utils/date'

export function taskCalendarDate(task: Task): string | undefined {
  if (task.occurrenceDate) return task.occurrenceDate
  if (task.scheduledDate) return task.scheduledDate
  if (task.dueDate) return localDateFromIso(task.dueDate)
  return undefined
}

export function isTaskOnDate(task: Task, date: string): boolean {
  if (!isVisibleTask(task) || task.status === 'archived') return false
  if (task.scheduledDate === date || task.occurrenceDate === date) return true
  if (task.dueDate && localDateFromIso(task.dueDate) === date) return true
  return false
}

export function isUnscheduledTask(task: Task): boolean {
  return isVisibleTask(task) && taskCalendarDate(task) === undefined
}

export function isOverdueForToday(task: Task, today: string): boolean {
  if (!isVisibleTask(task) || task.status !== 'pending' || task.skippedAt !== undefined) {
    return false
  }
  if (isTaskOverdue(task, today)) return true
  const scheduled = task.scheduledDate ?? task.occurrenceDate
  return Boolean(scheduled && scheduled < today)
}

export function isCompletedOnDate(task: Task, date: string): boolean {
  if (task.status !== 'completed') return false
  if (isTaskOnDate(task, date)) return true
  if (task.completedAt && toLocalDateString(new Date(task.completedAt)) === date) {
    return true
  }
  return isUnscheduledTask(task)
}

export function tasksForDate(tasks: Task[], date: string): Task[] {
  return tasks.filter((task) => isTaskOnDate(task, date) && task.skippedAt === undefined)
}
