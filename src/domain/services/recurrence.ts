import type { RecurrenceRule } from '@/domain/value-objects/recurrence'
import { ValidationError } from '@/shared/errors/AppError'
import {
  addCalendarDays,
  calendarWeekday,
  daysBetween,
  daysInMonth,
  maxCalendarDate,
  monthsBetween,
  parseCalendarDate,
  weeksBetween,
} from '@/shared/utils/calendar-date'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIMEZONE_PATTERN = /^[A-Za-z0-9_+\-/]+$/

export function validateRecurrenceRule(rule: RecurrenceRule): RecurrenceRule {
  if (!DATE_PATTERN.test(rule.startDate)) {
    throw new ValidationError('Recurrence start date must be YYYY-MM-DD.')
  }
  if (rule.endDate && !DATE_PATTERN.test(rule.endDate)) {
    throw new ValidationError('Recurrence end date must be YYYY-MM-DD.')
  }
  if (rule.endDate && rule.endDate < rule.startDate) {
    throw new ValidationError('Recurrence end date cannot be before the start date.')
  }
  if (!Number.isInteger(rule.interval) || rule.interval < 1) {
    throw new ValidationError('Recurrence interval must be a whole number of at least 1.')
  }
  if (rule.maxOccurrences !== undefined) {
    if (!Number.isInteger(rule.maxOccurrences) || rule.maxOccurrences < 1) {
      throw new ValidationError('Maximum occurrences must be a whole number of at least 1.')
    }
  }
  if (!rule.timezone || !TIMEZONE_PATTERN.test(rule.timezone)) {
    throw new ValidationError('A recurrence timezone is required.')
  }

  if (rule.type === 'weekdays') {
    const weekdays = uniqueWeekdays(rule.weekdays)
    if (weekdays.length === 0) {
      throw new ValidationError('Select at least one weekday.')
    }
    return { ...rule, weekdays, interval: 1 }
  }

  if (rule.type === 'weekly' || (rule.type === 'custom' && rule.customUnit === 'weeks')) {
    const weekdays = uniqueWeekdays(rule.weekdays)
    return weekdays.length > 0 ? { ...rule, weekdays } : { ...rule, weekdays: undefined }
  }

  if (rule.type === 'monthly') {
    const monthlyMode = rule.monthlyMode ?? 'dayOfMonth'
    if (monthlyMode === 'dayOfMonth') {
      const dayOfMonth = rule.dayOfMonth ?? parseCalendarDate(rule.startDate).day
      if (!Number.isInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
        throw new ValidationError('Monthly day must be between 1 and 31.')
      }
      return { ...rule, monthlyMode, dayOfMonth }
    }
    const weekday = rule.weekday ?? calendarWeekday(rule.startDate)
    const weekdayOrdinal = rule.weekdayOrdinal ?? 1
    if (weekday < 0 || weekday > 6) {
      throw new ValidationError('Monthly weekday must be between 0 and 6.')
    }
    return { ...rule, monthlyMode, weekday, weekdayOrdinal }
  }

  if (rule.type === 'custom') {
    const customUnit = rule.customUnit ?? 'days'
    return { ...rule, customUnit }
  }

  return rule
}

function uniqueWeekdays(weekdays: number[] | undefined): number[] {
  return [...new Set((weekdays ?? []).filter((day) => day >= 0 && day <= 6))].sort(
    (left, right) => left - right,
  )
}

function usesDayInterval(rule: RecurrenceRule): boolean {
  return rule.type === 'daily' || (rule.type === 'custom' && (rule.customUnit ?? 'days') === 'days')
}

function usesWeekInterval(rule: RecurrenceRule): boolean {
  return rule.type === 'weekly' || (rule.type === 'custom' && rule.customUnit === 'weeks')
}

function nthWeekdayOfMonth(
  year: number,
  month: number,
  weekday: number,
  ordinal: number,
): string | undefined {
  const lastDay = daysInMonth(year, month)
  if (ordinal === -1) {
    for (let day = lastDay; day >= 1; day -= 1) {
      const value = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      if (calendarWeekday(value) === weekday) return value
    }
    return undefined
  }

  let seen = 0
  for (let day = 1; day <= lastDay; day += 1) {
    const value = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    if (calendarWeekday(value) === weekday) {
      seen += 1
      if (seen === ordinal) return value
    }
  }
  return undefined
}

export function matchesRecurrence(rule: RecurrenceRule, date: string): boolean {
  if (date < rule.startDate) return false
  if (rule.endDate && date > rule.endDate) return false

  if (usesDayInterval(rule)) {
    return daysBetween(rule.startDate, date) % rule.interval === 0
  }

  if (rule.type === 'weekdays') {
    return (rule.weekdays ?? []).includes(calendarWeekday(date))
  }

  if (usesWeekInterval(rule)) {
    if (weeksBetween(rule.startDate, date) % rule.interval !== 0) return false
    const weekdays = rule.weekdays ?? []
    if (weekdays.length > 0) return weekdays.includes(calendarWeekday(date))
    return calendarWeekday(date) === calendarWeekday(rule.startDate)
  }

  if (rule.type === 'monthly') {
    if (monthsBetween(rule.startDate, date) % rule.interval !== 0) return false
    const { year, month, day } = parseCalendarDate(date)
    if ((rule.monthlyMode ?? 'dayOfMonth') === 'weekdayPattern') {
      const target = nthWeekdayOfMonth(
        year,
        month,
        rule.weekday ?? calendarWeekday(rule.startDate),
        rule.weekdayOrdinal ?? 1,
      )
      return target === date
    }
    const targetDay = Math.min(rule.dayOfMonth ?? parseCalendarDate(rule.startDate).day, daysInMonth(year, month))
    return day === targetDay
  }

  return false
}

export function listOccurrenceDates(
  rule: RecurrenceRule,
  fromDate: string,
  toDate: string,
  alreadyGenerated = 0,
): string[] {
  const validated = validateRecurrenceRule(rule)
  if (toDate < fromDate) return []

  const dates: string[] = []
  let cursor = maxCalendarDate(fromDate, validated.startDate)
  const limit = validated.maxOccurrences ?? Number.POSITIVE_INFINITY
  let generated = alreadyGenerated

  while (cursor <= toDate && generated < limit) {
    if (matchesRecurrence(validated, cursor)) {
      dates.push(cursor)
      generated += 1
    }
    cursor = addCalendarDays(cursor, 1)
  }

  return dates
}

export function nextOccurrenceDate(
  rule: RecurrenceRule,
  fromDate: string,
  alreadyGenerated = 0,
): string | undefined {
  const validated = validateRecurrenceRule(rule)
  if (validated.maxOccurrences !== undefined && alreadyGenerated >= validated.maxOccurrences) {
    return undefined
  }

  let cursor = maxCalendarDate(fromDate, validated.startDate)
  const horizon = addCalendarDays(cursor, 366 * 2)
  const end = validated.endDate && validated.endDate < horizon ? validated.endDate : horizon

  while (cursor <= end) {
    if (matchesRecurrence(validated, cursor)) return cursor
    cursor = addCalendarDays(cursor, 1)
  }
  return undefined
}

export function describeRecurrence(rule: RecurrenceRule): string {
  const interval = rule.interval
  if (rule.type === 'daily') {
    return interval === 1 ? 'Every day' : `Every ${interval} days`
  }
  if (rule.type === 'weekdays') {
    return `On selected weekdays`
  }
  if (rule.type === 'weekly') {
    return interval === 1 ? 'Every week' : `Every ${interval} weeks`
  }
  if (rule.type === 'monthly') {
    if ((rule.monthlyMode ?? 'dayOfMonth') === 'weekdayPattern') {
      return 'Monthly weekday pattern'
    }
    return `Monthly on day ${rule.dayOfMonth ?? parseCalendarDate(rule.startDate).day}`
  }
  const unit = rule.customUnit ?? 'days'
  return `Every ${interval} ${unit}`
}
