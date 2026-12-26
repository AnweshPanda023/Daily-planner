import type { Note, NoteDraft } from '@/domain/entities/note'
import type { NoteRepository } from '@/domain/repositories/note-repository'
import { NotFoundError, ValidationError } from '@/shared/errors/AppError'
import { createId } from '@/shared/utils/id'
import { now } from '@/shared/utils/time'

export class NoteService {
  private readonly notes: NoteRepository

  constructor(notes: NoteRepository) {
    this.notes = notes
  }

  async list(search = ''): Promise<Note[]> {
    const query = search.trim().toLowerCase()
    const notes = await this.notes.list()
    return notes
      .filter((note) => {
        if (!query) return true
        return `${note.title} ${note.content}`.toLowerCase().includes(query)
      })
      .sort((left, right) => right.updatedAt - left.updatedAt)
  }

  async getById(id: string): Promise<Note> {
    const note = await this.notes.getById(id)
    if (!note) throw new NotFoundError('Note', id)
    return note
  }

  async create(draft: NoteDraft): Promise<Note> {
    const title = draft.title.trim()
    if (!title) throw new ValidationError('Note title is required.')
    const timestamp = now()
    const note: Note = {
      id: createId(),
      title,
      content: draft.content,
      linkedTaskId: draft.linkedTaskId || undefined,
      createdAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'local',
    }
    await this.notes.save(note)
    return note
  }

  async update(id: string, draft: NoteDraft): Promise<Note> {
    const existing = await this.getById(id)
    const title = draft.title.trim()
    if (!title) throw new ValidationError('Note title is required.')
    const updated: Note = {
      ...existing,
      title,
      content: draft.content,
      linkedTaskId: draft.linkedTaskId || undefined,
      updatedAt: now(),
      syncStatus: 'pending',
    }
    await this.notes.save(updated)
    return updated
  }

  async remove(id: string): Promise<void> {
    const existing = await this.getById(id)
    const timestamp = now()
    await this.notes.save({
      ...existing,
      deletedAt: timestamp,
      updatedAt: timestamp,
      syncStatus: 'pending',
    })
  }
}
