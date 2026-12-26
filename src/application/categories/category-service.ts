import type { Category } from '@/domain/entities/category'
import type { CategoryRepository } from '@/domain/repositories/category-repository'
import { NotFoundError, ValidationError } from '@/shared/errors/AppError'
import { createId } from '@/shared/utils/id'
import { now } from '@/shared/utils/time'

const DEFAULT_CATEGORIES = [
  { name: 'Work', color: '#0f766e' },
  { name: 'Personal', color: '#2563eb' },
  { name: 'Health', color: '#c2410c' },
] as const

export class CategoryService {
  private readonly categories: CategoryRepository

  constructor(categories: CategoryRepository) {
    this.categories = categories
  }

  async list(): Promise<Category[]> {
    return (await this.categories.list()).sort((left, right) =>
      left.name.localeCompare(right.name),
    )
  }

  async create(name: string, color: string): Promise<Category> {
    const trimmed = name.trim()
    if (!trimmed) {
      throw new ValidationError('Category name is required.')
    }

    const timestamp = now()
    const category: Category = {
      id: createId(),
      name: trimmed,
      color,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }
    await this.categories.save(category)
    return category
  }

  async remove(id: string): Promise<void> {
    const existing = await this.categories.getById(id)
    if (!existing) {
      throw new NotFoundError('Category', id)
    }
    const timestamp = now()
    await this.categories.save({
      ...existing,
      deletedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    })
  }

  async seedDefaultsIfEmpty(): Promise<void> {
    const existing = await this.categories.list()
    if (existing.length > 0) return
    for (const item of DEFAULT_CATEGORIES) {
      await this.create(item.name, item.color)
    }
  }
}
