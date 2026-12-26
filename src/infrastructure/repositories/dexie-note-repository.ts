import type { Note } from '@/domain/entities/note'
import type { NoteRepository } from '@/domain/repositories/note-repository'
import type { MomentumDatabase } from '@/infrastructure/database/momentum-db'
import { withoutDeleted } from '@/infrastructure/repositories/dexie-helpers'

export class DexieNoteRepository implements NoteRepository {
  private readonly db: MomentumDatabase

  constructor(db: MomentumDatabase) {
    this.db = db
  }

  async getById(id: string): Promise<Note | undefined> {
    const note = await this.db.notes.get(id)
    if (!note || note.deletedAt !== undefined) return undefined
    return note
  }

  async list(): Promise<Note[]> {
    return withoutDeleted(await this.db.notes.toArray())
  }

  async save(note: Note): Promise<void> {
    await this.db.notes.put(note)
  }

  async saveMany(notes: Note[]): Promise<void> {
    await this.db.notes.bulkPut(notes)
  }
}
