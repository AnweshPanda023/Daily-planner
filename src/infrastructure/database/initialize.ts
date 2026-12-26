import { AppError } from '@/shared/errors/AppError'
import { MomentumDatabase } from '@/infrastructure/database/momentum-db'

export async function openDatabase(
  database = new MomentumDatabase(),
): Promise<MomentumDatabase> {
  try {
    await database.open()
    return database
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'IndexedDB could not be opened in this browser.'
    throw new AppError(
      `Local storage is unavailable. ${message}`,
      'DATABASE_INIT_FAILED',
    )
  }
}
