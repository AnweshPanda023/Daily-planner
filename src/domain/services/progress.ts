import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { Task } from '@/domain/entities/task'
import { isVisibleTask } from '@/domain/services/task-query'
import {
  addDays,
  localDateFromIso,
  parseLocalDate,
  toLocalDateString,
} from '@/shared/utils/date'

export function isTaskForToday(task: Task, today: string): boolean {
  if (!isVisibleTask(task) || task.status === 'archived' || task.skippedAt !== undefined) {
    return false
  }
  if (task.scheduledDate === today) return true
  if (task.dueDate && localDateFromIso(task.dueDate) === today) return true
  return false
}

export function isTaskOverdue(task: Task, today: string): boolean {
  if (
    !isVisibleTask(task) ||
    task.status !== 'pending' ||
    task.skippedAt !== undefined ||
    !task.dueDate
  ) {
    return false
  }
  return localDateFromIso(task.dueDate) < today
}

export interface DashboardMetrics {
  todayTotal: number
  todayCompleted: number
  todayPending: number
  completionPercent: number
  priorityTasks: Task[]
  upcomingDeadlines: Task[]
  habitsTotal: number
  habitsCompleted: number
}

export function calculateDashboardMetrics(
  tasks: Task[],
  habits: Habit[],
  logs: HabitLog[],
  today: string,
): DashboardMetrics {
  const visibleTasks = tasks.filter(isVisibleTask)
  const todayTasks = visibleTasks.filter((task) => isTaskForToday(task, today))
  const todayCompleted = todayTasks.filter((task) => task.status === 'completed').length
  const todayPending = todayTasks.filter((task) => task.status === 'pending').length
  const todayTotal = todayTasks.length
  const completionPercent =
    todayTotal === 0 ? 0 : Math.round((todayCompleted / todayTotal) * 100)

  const upcomingLimitDate = toLocalDateString(
    addDays(parseLocalDate(today), 7),
  )

  const upcomingDeadlines = visibleTasks
    .filter((task) => {
      if (task.status !== 'pending' || task.skippedAt !== undefined || !task.dueDate) {
        return false
      }
      const due = localDateFromIso(task.dueDate)
      return due >= today && due <= upcomingLimitDate
    })
    .sort((left, right) => (left.dueDate ?? '').localeCompare(right.dueDate ?? ''))
    .slice(0, 6)

  const activeHabits = habits.filter(
    (habit) => habit.deletedAt === undefined && habit.archivedAt === undefined,
  )
  const completedHabitIds = new Set(
    logs
      .filter((log) => log.date === today && log.completed)
      .map((log) => log.habitId),
  )

  return {
    todayTotal,
    todayCompleted,
    todayPending,
    completionPercent,
    priorityTasks: todayTasks
      .filter((task) => task.status === 'pending' && task.priority === 'high')
      .slice(0, 6),
    upcomingDeadlines,
    habitsTotal: activeHabits.length,
    habitsCompleted: activeHabits.filter((habit) => completedHabitIds.has(habit.id))
      .length,
  }
}
