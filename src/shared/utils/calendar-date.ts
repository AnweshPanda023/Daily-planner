const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export interface CalendarParts {
  year: number
  month: number
  day: number
}

export function parseCalendarDate(value: string): CalendarParts {
  if (!YMD_PATTERN.test(value)) {
    throw new Error(`Invalid calendar date: ${value}`)
  }
  const [year, month, day] = value.split('-').map(Number)
  return { year: year ?? 0, month: month ?? 1, day: day ?? 1 }
}

export function formatCalendarDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function addCalendarDays(value: string, amount: number): string {
  const { year, month, day } = parseCalendarDate(value)
  const utc = new Date(Date.UTC(year, month - 1, day + amount))
  return formatCalendarDate(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate())
}

export function calendarWeekday(value: string): number {
  const { year, month, day } = parseCalendarDate(value)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function daysBetween(start: string, end: string): number {
  const left = parseCalendarDate(start)
  const right = parseCalendarDate(end)
  const leftUtc = Date.UTC(left.year, left.month - 1, left.day)
  const rightUtc = Date.UTC(right.year, right.month - 1, right.day)
  return Math.round((rightUtc - leftUtc) / 86_400_000)
}

export function startOfCalendarWeek(value: string): string {
  const weekday = calendarWeekday(value)
  const offset = weekday === 0 ? -6 : 1 - weekday
  return addCalendarDays(value, offset)
}

export function weeksBetween(start: string, end: string): number {
  return Math.floor(daysBetween(startOfCalendarWeek(start), startOfCalendarWeek(end)) / 7)
}

export function monthsBetween(start: string, end: string): number {
  const left = parseCalendarDate(start)
  const right = parseCalendarDate(end)
  return (right.year - left.year) * 12 + (right.month - left.month)
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function compareCalendarDates(left: string, right: string): number {
  return left.localeCompare(right)
}

export function maxCalendarDate(left: string, right: string): string {
  return left >= right ? left : right
}

export function minCalendarDate(left: string, right: string): string {
  return left <= right ? left : right
}

export function defaultTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

export function todayInTimeZone(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now)
  } catch {
    return formatCalendarDate(now.getFullYear(), now.getMonth() + 1, now.getDate())
  }
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}
