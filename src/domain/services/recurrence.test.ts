import { describe, expect, it } from 'vitest'
import {
  listOccurrenceDates,
  matchesRecurrence,
  nextOccurrenceDate,
  validateRecurrenceRule,
} from '@/domain/services/recurrence'
import type { RecurrenceRule } from '@/domain/value-objects/recurrence'

function rule(overrides: Partial<RecurrenceRule> = {}): RecurrenceRule {
  return {
    type: 'daily',
    interval: 1,
    startDate: '2026-01-01',
    timezone: 'UTC',
    ...overrides,
  }
}

describe('recurrence calculation', () => {
  it('repeats every day', () => {
    expect(listOccurrenceDates(rule(), '2026-01-01', '2026-01-03')).toEqual([
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
    ])
  })

  it('repeats every 2 or 3 days', () => {
    expect(listOccurrenceDates(rule({ interval: 2 }), '2026-01-01', '2026-01-07')).toEqual([
      '2026-01-01',
      '2026-01-03',
      '2026-01-05',
      '2026-01-07',
    ])
    expect(listOccurrenceDates(rule({ interval: 3 }), '2026-01-01', '2026-01-07')).toEqual([
      '2026-01-01',
      '2026-01-04',
      '2026-01-07',
    ])
  })

  it('supports selected weekdays', () => {
    expect(
      listOccurrenceDates(
        rule({ type: 'weekdays', weekdays: [1, 3, 5] }),
        '2026-01-01',
        '2026-01-09',
      ),
    ).toEqual(['2026-01-02', '2026-01-05', '2026-01-07', '2026-01-09'])
  })

  it('supports every 2 weeks on the start weekday', () => {
    expect(
      listOccurrenceDates(
        rule({ type: 'weekly', interval: 2, startDate: '2026-01-04' }),
        '2026-01-04',
        '2026-02-01',
      ),
    ).toEqual(['2026-01-04', '2026-01-18', '2026-02-01'])
  })

  it('clamps monthly days for shorter months and leap years', () => {
    expect(
      listOccurrenceDates(
        rule({
          type: 'monthly',
          startDate: '2026-01-31',
          dayOfMonth: 31,
        }),
        '2026-01-31',
        '2026-03-31',
      ),
    ).toEqual(['2026-01-31', '2026-02-28', '2026-03-31'])

    expect(
      matchesRecurrence(
        rule({
          type: 'monthly',
          startDate: '2024-01-31',
          dayOfMonth: 31,
        }),
        '2024-02-29',
      ),
    ).toBe(true)
  })

  it('honors end dates and maximum occurrence counts', () => {
    expect(
      listOccurrenceDates(rule({ endDate: '2026-01-03' }), '2026-01-01', '2026-01-10'),
    ).toEqual(['2026-01-01', '2026-01-02', '2026-01-03'])
    expect(
      listOccurrenceDates(rule({ maxOccurrences: 2 }), '2026-01-01', '2026-01-10'),
    ).toEqual(['2026-01-01', '2026-01-02'])
  })

  it('finds the next occurrence and rejects invalid rules', () => {
    expect(nextOccurrenceDate(rule({ interval: 3 }), '2026-01-02')).toBe('2026-01-04')
    expect(() => validateRecurrenceRule(rule({ interval: 0 }))).toThrow(/interval/i)
    expect(() =>
      validateRecurrenceRule(rule({ type: 'weekdays', weekdays: [] })),
    ).toThrow(/weekday/i)
  })
})
