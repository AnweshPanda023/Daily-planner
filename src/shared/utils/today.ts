import { toLocalDateString } from '@/shared/utils/date'

export function todayLocalDate(): string {
  return toLocalDateString(new Date())
}
