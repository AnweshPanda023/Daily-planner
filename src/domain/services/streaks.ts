import type { Habit } from '@/domain/entities/habit'
import type { HabitLog } from '@/domain/entities/habit-log'
import {
  addDays,
  parseLocalDate,
  startOfWeek,
  toLocalDateString,
} from '@/shared/utils/date'

function completedDates(logs: HabitLog[]): Set<string> {
  return new Set(
    logs.filter((log) => log.completed).map((log) => log.date),
  )
}

export function calculateDailyStreak(
  logs: HabitLog[],
  today: string,
): number {
  const completed = completedDates(logs)
  let cursor = parseLocalDate(today)

  if (!completed.has(today)) {
    cursor = addDays(cursor, -1)
  }

  let streak = 0
  while (completed.has(toLocalDateString(cursor))) {
    streak += 1
    cursor = addDays(cursor, -1)
  }
  return streak
}

function weeklyCompletionCount(
  completed: Set<string>,
  weekStart: Date,
): number {
  let count = 0
  for (let offset = 0; offset < 7; offset += 1) {
    if (completed.has(toLocalDateString(addDays(weekStart, offset)))) {
      count += 1
    }
  }
  return count
}

export function calculateWeeklyStreak(
  logs: HabitLog[],
  targetDays: number,
  today: string,
): number {
  const completed = completedDates(logs)
  let weekStart = startOfWeek(parseLocalDate(today))
  const currentWeekCount = weeklyCompletionCount(completed, weekStart)

  if (currentWeekCount < targetDays) {
    weekStart = addDays(weekStart, -7)
  }

  let streak = 0
  while (weeklyCompletionCount(completed, weekStart) >= targetDays) {
    streak += 1
    weekStart = addDays(weekStart, -7)
  }
  return streak
}

export function calculateHabitStreak(
  habit: Habit,
  logs: HabitLog[],
  today: string,
): number {
  if (habit.frequency === 'weekly') {
    return calculateWeeklyStreak(logs, habit.targetDays, today)
  }
  return calculateDailyStreak(logs, today)
}
