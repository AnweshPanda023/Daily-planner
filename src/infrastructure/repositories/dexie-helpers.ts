export function withoutDeleted<T extends { deletedAt?: number }>(records: T[]): T[] {
  return records.filter((record) => record.deletedAt === undefined)
}

export function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error.name === 'ConstraintError' || error.name === 'BulkError')
  )
}
