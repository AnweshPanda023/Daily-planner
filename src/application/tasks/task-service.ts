import type { RecurrenceService } from '@/application/recurrence/recurrence-service'
import type { Subtask } from '@/domain/entities/subtask'
import type { Task, TaskDraft } from '@/domain/entities/task'
import type { SubtaskRepository } from '@/domain/repositories/subtask-repository'
import type { TaskRepository } from '@/domain/repositories/task-repository'
import type { UnitOfWork } from '@/domain/repositories/unit-of-work'
import {
  filterAndSortTasks,
  type TaskQuery,
} from '@/domain/services/task-query'
import { NotFoundError, ValidationError } from '@/shared/errors/AppError'
import { localDateFromIso } from '@/shared/utils/date'
import { createId } from '@/shared/utils/id'
import { todayLocalDate } from '@/shared/utils/today'
import { now } from '@/shared/utils/time'

export class TaskService {
  private readonly tasks: TaskRepository
  private readonly subtasks: SubtaskRepository
  private readonly unitOfWork: UnitOfWork
  private readonly recurrence?: RecurrenceService

  constructor(
    tasks: TaskRepository,
    subtasks: SubtaskRepository,
    unitOfWork: UnitOfWork,
    recurrence?: RecurrenceService,
  ) {
    this.tasks = tasks
    this.subtasks = subtasks
    this.unitOfWork = unitOfWork
    this.recurrence = recurrence
  }

  async list(query: TaskQuery = {}): Promise<Task[]> {
    await this.recurrence?.generateDueOccurrences()
    return filterAndSortTasks(await this.tasks.list(), query)
  }

  async getById(id: string): Promise<Task> {
    const task = await this.tasks.getById(id)
    if (!task) throw new NotFoundError('Task', id)
    return task
  }

  async create(draft: TaskDraft): Promise<Task> {
    if (draft.recurrence) {
      if (!this.recurrence) {
        throw new ValidationError('Recurring tasks are not available.')
      }
      return this.recurrence.createSeries({
        title: draft.title,
        description: draft.description,
        categoryId: draft.categoryId,
        priority: draft.priority,
        estimatedMinutes: draft.estimatedMinutes,
        dueDate: draft.dueDate,
        recurrence: draft.recurrence,
      })
    }

    const title = draft.title.trim()
    if (!title) throw new ValidationError('Task title is required.')

    const timestamp = now()
    const status = draft.status ?? 'pending'
    const task: Task = {
      id: createId(),
      title,
      description: draft.description?.trim() || undefined,
      categoryId: draft.categoryId || undefined,
      priority: draft.priority,
      status,
      dueDate: draft.dueDate || undefined,
      scheduledDate:
        draft.scheduledDate ||
        (draft.dueDate ? localDateFromIso(draft.dueDate) : todayLocalDate()),
      estimatedMinutes: draft.estimatedMinutes,
      createdAt: timestamp,
      updatedAt: timestamp,
      completedAt: status === 'completed' ? timestamp : undefined,
      syncStatus: 'local',
    }
    await this.tasks.save(task)
    return task
  }

  async update(id: string, draft: TaskDraft): Promise<Task> {
    const existing = await this.getById(id)
    const title = draft.title.trim()
    if (!title) throw new ValidationError('Task title is required.')

    const timestamp = now()
    const status = draft.status ?? existing.status
    const updated: Task = {
      ...existing,
      title,
      description: draft.description?.trim() || undefined,
      categoryId: draft.categoryId || undefined,
      priority: draft.priority,
      status,
      dueDate: draft.dueDate || undefined,
      scheduledDate: draft.scheduledDate || undefined,
      estimatedMinutes: draft.estimatedMinutes,
      updatedAt: timestamp,
      skippedAt: status === 'completed' ? undefined : existing.skippedAt,
      completedAt:
        status === 'completed'
          ? (existing.completedAt ?? timestamp)
          : undefined,
      syncStatus: 'pending',
    }
    await this.tasks.save(updated)
    return updated
  }

  async setCompleted(id: string, completed: boolean): Promise<Task> {
    const existing = await this.getById(id)
    const timestamp = now()
    const updated: Task = {
      ...existing,
      status: completed ? 'completed' : 'pending',
      skippedAt: completed ? undefined : existing.skippedAt,
      completedAt: completed ? timestamp : undefined,
      updatedAt: timestamp,
      syncStatus: 'pending',
    }
    await this.tasks.save(updated)
    return updated
  }

  async remove(id: string): Promise<void> {
    const existing = await this.getById(id)
    const timestamp = now()
    await this.unitOfWork.runInTransaction(async () => {
      await this.tasks.save({
        ...existing,
        deletedAt: timestamp,
        updatedAt: timestamp,
        syncStatus: 'pending',
      })
      const related = await this.subtasks.listByTask(id)
      await this.subtasks.saveMany(
        related.map((subtask) => ({
          ...subtask,
          deletedAt: timestamp,
          updatedAt: timestamp,
          syncStatus: 'pending',
        })),
      )
    })
  }

  async listSubtasks(taskId: string): Promise<Subtask[]> {
    await this.getById(taskId)
    return this.subtasks.listByTask(taskId)
  }

  async addSubtask(taskId: string, title: string): Promise<Subtask> {
    await this.getById(taskId)
    const trimmed = title.trim()
    if (!trimmed) throw new ValidationError('Subtask title is required.')
    const timestamp = now()
    const subtask: Subtask = {
      id: createId(),
      taskId,
      title: trimmed,
      completed: false,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }
    await this.subtasks.save(subtask)
    return subtask
  }

  async setSubtaskCompleted(id: string, completed: boolean): Promise<Subtask> {
    const existing = await this.subtasks.getById(id)
    if (!existing) throw new NotFoundError('Subtask', id)
    const updated: Subtask = {
      ...existing,
      completed,
      updatedAt: now(),
      syncStatus: 'pending',
    }
    await this.subtasks.save(updated)
    return updated
  }

  async removeSubtask(id: string): Promise<void> {
    const existing = await this.subtasks.getById(id)
    if (!existing) throw new NotFoundError('Subtask', id)
    const timestamp = now()
    await this.subtasks.save({
      ...existing,
      deletedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    })
  }
}
