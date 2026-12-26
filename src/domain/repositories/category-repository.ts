import type { Category } from '@/domain/entities/category'

export interface CategoryRepository {
  getById(id: string): Promise<Category | undefined>
  list(): Promise<Category[]>
  save(category: Category): Promise<void>
  saveMany(categories: Category[]): Promise<void>
}
