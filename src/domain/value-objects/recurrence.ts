export const RECURRENCE_TYPES = [
  'daily',
  'weekdays',
  'weekly',
  'monthly',
  'custom',
] as const
export type RecurrenceType = (typeof RECURRENCE_TYPES)[number]

export const CUSTOM_UNITS = ['days', 'weeks'] as const
export type CustomUnit = (typeof CUSTOM_UNITS)[number]

export const MONTHLY_MODES = ['dayOfMonth', 'weekdayPattern'] as const
export type MonthlyMode = (typeof MONTHLY_MODES)[number]

export const WEEKDAY_ORDINALS = [1, 2, 3, 4, -1] as const
export type WeekdayOrdinal = (typeof WEEKDAY_ORDINALS)[number]

export const EDIT_SCOPES = ['occurrence', 'future', 'series'] as const
export type EditScope = (typeof EDIT_SCOPES)[number]

export interface RecurrenceRule {
  type: RecurrenceType
  interval: number
  weekdays?: number[]
  monthlyMode?: MonthlyMode
  dayOfMonth?: number
  weekday?: number
  weekdayOrdinal?: WeekdayOrdinal
  customUnit?: CustomUnit
  startDate: string
  endDate?: string
  maxOccurrences?: number
  timezone: string
}

export const CATCH_UP_DAYS = 30
export const LOOKAHEAD_DAYS = 14
export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
