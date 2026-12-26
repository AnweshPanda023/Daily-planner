import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { Task } from '@/domain/entities/task'
import { isTaskOverdue, isTaskForToday } from '@/domain/services/progress'
import { isVisibleTask } from '@/domain/services/task-query'
import {
  addDays,
  parseLocalDate,
  startOfWeek,
  toLocalDateString,
} from '@/shared/utils/date'

export interface DailyCompletionPoint {
  date: string
  total: number
  completed: number
  rate: number
}

export interface WeeklyTrendPoint {
  weekStart: string
  completed: number
}

export interface HabitConsistencyPoint {
  habitId: string
  name: string
  completedDays: number
  rate: number
}

export interface AnalyticsSnapshot {
  dailyCompletion: DailyCompletionPoint[]
  weeklyTrend: WeeklyTrendPoint[]
  completedOverTime: Array<{ date: string; completed: number }>
  habitConsistency: HabitConsistencyPoint[]
  pendingCount: number
  overdueCount: number
}

export function buildAnalytics(
  tasks: Task[],
  habits: Habit[],
  logs: HabitLog[],
  today: string,
): AnalyticsSnapshot {
  const visibleTasks = tasks.filter(isVisibleTask)
  const todayDate = parseLocalDate(today)
  const lastSevenDays = Array.from({ length: 7 }, (_, index) =>
    toLocalDateString(addDays(todayDate, index - 6)),
  )

  const dailyCompletion = lastSevenDays.map((date) => {
    const dayTasks = visibleTasks.filter((task) => isTaskForToday(task, date))
    const completed = dayTasks.filter((task) => task.status === 'completed').length
    const total = dayTasks.length
    return {
      date,
      total,
      completed,
      rate: total === 0 ? 0 : Math.round((completed / total) * 100),
    }
  })

  const weeklyTrend = Array.from({ length: 8 }, (_, index) => {
    const weekStart = startOfWeek(addDays(todayDate, (index - 7) * 7))
    const weekStartLabel = toLocalDateString(weekStart)
    const weekEndLabel = toLocalDateString(addDays(weekStart, 6))
    const completed = visibleTasks.filter((task) => {
      if (task.status !== 'completed' || !task.completedAt) return false
      const completedDate = toLocalDateString(new Date(task.completedAt))
      return completedDate >= weekStartLabel && completedDate <= weekEndLabel
    }).length
    return { weekStart: weekStartLabel, completed }
  })

  const completedOverTime = lastSevenDays.map((date) => ({
    date,
    completed: visibleTasks.filter((task) => {
      if (task.status !== 'completed' || !task.completedAt) return false
      return toLocalDateString(new Date(task.completedAt)) === date
    }).length,
  }))

  const windowStart = lastSevenDays[0] ?? today
  const activeHabits = habits.filter(
    (habit) => habit.deletedAt === undefined && habit.archivedAt === undefined,
  )
  const habitConsistency = activeHabits.map((habit) => {
    const completedDays = logs.filter(
      (log) =>
        log.habitId === habit.id &&
        log.completed &&
        log.date >= windowStart &&
        log.date <= today,
    ).length
    return {
      habitId: habit.id,
      name: habit.name,
      completedDays,
      rate: Math.round((completedDays / 7) * 100),
    }
  })

  return {
    dailyCompletion,
    weeklyTrend,
    completedOverTime,
    habitConsistency,
    pendingCount: visibleTasks.filter((task) => task.status === 'pending').length,
    overdueCount: visibleTasks.filter((task) => isTaskOverdue(task, today)).length,
  }
}
