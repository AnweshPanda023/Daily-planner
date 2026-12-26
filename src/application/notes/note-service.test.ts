import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { NoteService } from '@/application/notes/note-service'
import { createTestDatabase } from '@/test/db'

describe('NoteService', () => {
  let context: Awaited<ReturnType<typeof createTestDatabase>>
  let service: NoteService

  beforeEach(async () => {
    context = await createTestDatabase()
    service = new NoteService(context.notes)
  })

  afterEach(async () => {
    await context.close()
  })

  it('creates, searches, updates, and soft-deletes notes', async () => {
    const created = await service.create({
      title: 'Standup notes',
      content: 'Ship the backup flow',
    })
    await service.create({ title: 'Groceries', content: 'Milk' })

    expect((await service.list('backup')).map((note) => note.id)).toEqual([
      created.id,
    ])

    await service.update(created.id, {
      title: 'Standup recap',
      content: 'Backup restored',
    })
    expect((await service.getById(created.id)).title).toBe('Standup recap')

    await service.remove(created.id)
    await expect(service.getById(created.id)).rejects.toThrow(/not found/i)
    expect(await context.notes.list()).toHaveLength(1)
  })
})
