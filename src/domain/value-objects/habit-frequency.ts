export const HABIT_FREQUENCIES = ['daily', 'weekly'] as const
export type HabitFrequency = (typeof HABIT_FREQUENCIES)[number]
