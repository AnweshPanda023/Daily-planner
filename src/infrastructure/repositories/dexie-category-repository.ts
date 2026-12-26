import type { Category } from '@/domain/entities/category'
import type { CategoryRepository } from '@/domain/repositories/category-repository'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieCategoryRepository implements CategoryRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<Category | undefined> {
    const category = await this.db.categories.get(id)
    if (!category || category.deletedAt !== undefined) return undefined
    return category
  }

  async list(): Promise<Category[]> {
    return withoutDeleted(await this.db.categories.toArray())
  }

  async save(category: Category): Promise<void> {
    await this.db.categories.put(category)
  }

  async saveMany(categories: Category[]): Promise<void> {
    await this.db.categories.bulkPut(categories)
  }
}
