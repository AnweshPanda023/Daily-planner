import type { RecurringSeries } from '@/domain/entities/recurring-series'

export interface RecurringSeriesRepository {
  getById(id: string): Promise<RecurringSeries | undefined>
  list(): Promise<RecurringSeries[]>
  save(series: RecurringSeries): Promise<void>
}
