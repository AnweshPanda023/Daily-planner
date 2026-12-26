import { describe, expect, it } from 'vitest'
import type { HabitLog } from '@/domain/entities/habit-log'
import {
  calculateDailyStreak,
  calculateWeeklyStreak,
} from '@/domain/services/streaks'

function log(date: string, completed = true): HabitLog {
  return {
    id: date,
    habitId: 'habit-1',
    date,
    completed,
    createdAt: 1,
    updatedAt: 1,
    syncStatus: 'local',
  }
}

describe('streak calculations', () => {
  it('counts a daily streak through yesterday when today is still open', () => {
    expect(
      calculateDailyStreak(
        [log('2026-12-24'), log('2026-12-25')],
        '2026-12-26',
      ),
    ).toBe(2)
  })

  it('breaks a daily streak when yesterday was missed', () => {
    expect(calculateDailyStreak([log('2026-12-24')], '2026-12-26')).toBe(0)
  })

  it('counts weekly streaks only after the target is met', () => {
    const logs = [
      log('2026-12-14'),
      log('2026-12-15'),
      log('2026-12-16'),
      log('2026-12-21'),
      log('2026-12-22'),
    ]
    expect(calculateWeeklyStreak(logs, 3, '2026-12-26')).toBe(1)
  })
})
