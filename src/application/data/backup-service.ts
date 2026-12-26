import type { UnitOfWork } from '@/domain/repositories/unit-of-work'
import {
  backupFileSchema,
  type BackupFile,
  type BackupFileV2,
} from '@/domain/validation/records'
import { ValidationError } from '@/shared/errors/AppError'

export class BackupService {
  private readonly unitOfWork: UnitOfWork

  constructor(unitOfWork: UnitOfWork) {
    this.unitOfWork = unitOfWork
  }

  async exportJson(): Promise<string> {
    const data = await this.unitOfWork.exportAll()
    const payload: BackupFileV2 = {
      version: 2,
      exportedAt: new Date().toISOString(),
      data: {
        tasks: data.tasks as BackupFileV2['data']['tasks'],
        categories: data.categories as BackupFileV2['data']['categories'],
        habits: data.habits as BackupFileV2['data']['habits'],
        habitLogs: data.habitLogs as BackupFileV2['data']['habitLogs'],
        notes: data.notes as BackupFileV2['data']['notes'],
        subtasks: data.subtasks as BackupFileV2['data']['subtasks'],
        recurringSeries: data.recurringSeries as BackupFileV2['data']['recurringSeries'],
        timerSessions: data.timerSessions as BackupFileV2['data']['timerSessions'],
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
    await this.unitOfWork.replaceAll({
      tasks: backup.data.tasks,
      categories: backup.data.categories,
      habits: backup.data.habits,
      habitLogs: backup.data.habitLogs,
      notes: backup.data.notes,
      subtasks: backup.data.subtasks,
      recurringSeries: backup.version === 2 ? backup.data.recurringSeries : [],
      timerSessions: backup.version === 2 ? backup.data.timerSessions : [],
    })
  }
}
