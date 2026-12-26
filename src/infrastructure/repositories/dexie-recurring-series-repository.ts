import type { RecurringSeries } from '@/domain/entities/recurring-series'
import type { RecurringSeriesRepository } from '@/domain/repositories/recurring-series-repository'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieRecurringSeriesRepository implements RecurringSeriesRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<RecurringSeries | undefined> {
    const series = await this.db.recurringSeries.get(id)
    if (!series || series.deletedAt !== undefined) return undefined
    return series
  }

  async list(): Promise<RecurringSeries[]> {
    return withoutDeleted(await this.db.recurringSeries.toArray())
  }

  async save(series: RecurringSeries): Promise<void> {
    await this.db.recurringSeries.put(series)
  }
}
