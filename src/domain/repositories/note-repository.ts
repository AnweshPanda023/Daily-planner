import type { Note } from '@/domain/entities/note'

export interface NoteRepository {
  getById(id: string): Promise<Note | undefined>
  list(): Promise<Note[]>
  save(note: Note): Promise<void>
  saveMany(notes: Note[]): Promise<void>
}
