import type { Category } from '@/domain/entities/category'
import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import type { Task } from '@/domain/entities/task'
import type { TimerSession } from '@/domain/entities/timer-session'
import { isTaskOverdue, isTaskForToday } from '@/domain/services/progress'
import { isVisibleTask } from '@/domain/services/task-query'
import { minutesFromMs, sumTrackedDurationMs, trackedDurationMs } from '@/domain/services/timer'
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

export interface FocusTimePoint {
  date: string
  minutes: number
}

export interface NamedMinutes {
  id: string
  name: string
  minutes: number
}

export interface EstimateActualPoint {
  taskId: string
  title: string
  estimatedMinutes: number
  actualMinutes: number
}

export interface AnalyticsSnapshot {
  dailyCompletion: DailyCompletionPoint[]
  weeklyTrend: WeeklyTrendPoint[]
  completedOverTime: Array<{ date: string; completed: number }>
  habitConsistency: HabitConsistencyPoint[]
  pendingCount: number
  overdueCount: number
  focusMinutesToday: number
  focusMinutesThisWeek: number
  dailyFocus: FocusTimePoint[]
  timeByTask: NamedMinutes[]
  timeByCategory: NamedMinutes[]
  completedOccurrences: number
  missedOccurrences: number
  skippedOccurrences: number
  estimateVsActual: EstimateActualPoint[]
}

export function buildAnalytics(
  tasks: Task[],
  habits: Habit[],
  logs: HabitLog[],
  today: string,
  sessions: TimerSession[] = [],
  categories: Category[] = [],
): AnalyticsSnapshot {
  const visibleTasks = tasks.filter(isVisibleTask)
  const todayDate = parseLocalDate(today)
  const lastSevenDays = Array.from({ length: 7 }, (_, index) =>
    toLocalDateString(addDays(todayDate, index - 6)),
  )
  const weekStart = toLocalDateString(startOfWeek(todayDate))
  const trackedSessions = sessions.filter((session) => session.deletedAt === undefined)
  const nowMs = Date.now()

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
    const weekStartDate = startOfWeek(addDays(todayDate, (index - 7) * 7))
    const weekStartLabel = toLocalDateString(weekStartDate)
    const weekEndLabel = toLocalDateString(addDays(weekStartDate, 6))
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

  const dailyFocus = lastSevenDays.map((date) => ({
    date,
    minutes: minutesFromMs(
      sumTrackedDurationMs(
        trackedSessions.filter(
          (session) =>
            toLocalDateString(
              new Date(session.stoppedAt ?? session.pausedAt ?? session.updatedAt ?? session.startedAt),
            ) === date,
        ),
        nowMs,
      ),
    ),
  }))

  const focusMinutesToday =
    dailyFocus.find((point) => point.date === today)?.minutes ?? 0
  const focusMinutesThisWeek = minutesFromMs(
    sumTrackedDurationMs(
      trackedSessions.filter((session) => {
        const date = toLocalDateString(
          new Date(session.stoppedAt ?? session.pausedAt ?? session.updatedAt ?? session.startedAt),
        )
        return date >= weekStart && date <= today
      }),
      nowMs,
    ),
  )

  const timeByTask = visibleTasks
    .map((task) => ({
      id: task.id,
      name: task.title,
      minutes: minutesFromMs(
        sumTrackedDurationMs(
          trackedSessions.filter((session) => session.taskId === task.id),
          nowMs,
        ),
      ),
    }))
    .filter((item) => item.minutes > 0)
    .sort((left, right) => right.minutes - left.minutes)
    .slice(0, 8)

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const categoryTotals = new Map<string, number>()
  for (const session of trackedSessions) {
    const key = session.categoryId ?? 'uncategorized'
    categoryTotals.set(
      key,
      (categoryTotals.get(key) ?? 0) + minutesFromMs(trackedDurationMs(session, nowMs)),
    )
  }
  const timeByCategory = [...categoryTotals.entries()]
    .map(([id, minutes]) => ({
      id,
      name: id === 'uncategorized' ? 'Uncategorized' : (categoryNames.get(id) ?? 'Unknown'),
      minutes,
    }))
    .sort((left, right) => right.minutes - left.minutes)

  const recurring = visibleTasks.filter((task) => task.seriesId)
  const completedOccurrences = recurring.filter((task) => task.status === 'completed').length
  const skippedOccurrences = recurring.filter((task) => task.skippedAt !== undefined).length
  const missedOccurrences = recurring.filter(
    (task) =>
      task.status === 'pending' &&
      task.skippedAt === undefined &&
      (task.occurrenceDate ?? task.scheduledDate ?? '') < today,
  ).length

  const estimateVsActual = visibleTasks
    .map((task) => ({
      taskId: task.id,
      title: task.title,
      estimatedMinutes: task.estimatedMinutes ?? 0,
      actualMinutes:
        task.actualMinutes && task.actualMinutes > 0
          ? task.actualMinutes
          : minutesFromMs(
              sumTrackedDurationMs(
                trackedSessions.filter((session) => session.taskId === task.id),
                nowMs,
              ),
            ),
    }))
    .filter((task) => task.estimatedMinutes > 0 || task.actualMinutes > 0)
    .slice(0, 8)

  return {
    dailyCompletion,
    weeklyTrend,
    completedOverTime,
    habitConsistency,
    pendingCount: visibleTasks.filter(
      (task) => task.status === 'pending' && task.skippedAt === undefined,
    ).length,
    overdueCount: visibleTasks.filter((task) => isTaskOverdue(task, today)).length,
    focusMinutesToday,
    focusMinutesThisWeek,
    dailyFocus,
    timeByTask,
    timeByCategory,
    completedOccurrences,
    missedOccurrences,
    skippedOccurrences,
    estimateVsActual,
  }
}
