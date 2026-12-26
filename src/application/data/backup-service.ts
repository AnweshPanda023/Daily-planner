import type { UnitOfWork } from '@/domain/repositories/unit-of-work'
import { backupFileSchema, type BackupFile } from '@/domain/validation/records'
import { ValidationError } from '@/shared/errors/AppError'

export class BackupService {
  private readonly unitOfWork: UnitOfWork

  constructor(unitOfWork: UnitOfWork) {
    this.unitOfWork = unitOfWork
  }

  async exportJson(): Promise<string> {
    const data = await this.unitOfWork.exportAll()
    const payload: BackupFile = {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        tasks: data.tasks as BackupFile['data']['tasks'],
        categories: data.categories as BackupFile['data']['categories'],
        habits: data.habits as BackupFile['data']['habits'],
        habitLogs: data.habitLogs as BackupFile['data']['habitLogs'],
        notes: data.notes as BackupFile['data']['notes'],
        subtasks: data.subtasks as BackupFile['data']['subtasks'],
      },
    }
    return JSON.stringify(payload, null, 2)
  }

  parse(raw: string): BackupFile {
    let parsed: unknown
    try {
      parsed = JSON.parse(raw) as unknown
    } catch {
      throw new ValidationError('The selected file is not valid JSON.')
    }

    const result = backupFileSchema.safeParse(parsed)
    if (!result.success) {
      throw new ValidationError('The backup file failed validation.')
    }
    return result.data
  }

  async importJson(raw: string): Promise<void> {
    const backup = this.parse(raw)
    await this.unitOfWork.replaceAll(backup.data)
  }
}
