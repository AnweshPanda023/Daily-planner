import { useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { fieldControlClassName } from '@/components/ui/Field'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAsyncData } from '@/shared/hooks/useAsyncData'

export function NotesPage() {
  const services = useServices()
  const [search, setSearch] = useState('')
  const notesState = useAsyncData(
    () => services.notes.list(search),
    [services, search],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes"
        description="Keep short notes and optionally link them to tasks."
        actions={
          <Link to="/notes/new">
            <Button>New note</Button>
          </Link>
        }
      />
      <label className="sr-only" htmlFor="note-search">
        Search notes
      </label>
      <input
        id="note-search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search notes"
        className={fieldControlClassName}
      />
      {notesState.loading ? <LoadingState label="Loading notes" /> : null}
      {notesState.error ? (
        <p className="text-sm text-[var(--danger)]">{notesState.error}</p>
      ) : null}
      {!notesState.loading && (notesState.data?.length ?? 0) === 0 ? (
        <EmptyState
          title={search ? 'No matching notes' : 'No notes yet'}
          description={
            search
              ? 'Try a different search.'
              : 'Notes are stored in IndexedDB and remain available offline.'
          }
        />
      ) : null}
      <ul className="space-y-3">
        {(notesState.data ?? []).map((note) => (
          <li key={note.id}>
            <Link
              to={`/notes/${note.id}`}
              className="block rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:bg-[var(--surface-muted)]"
            >
              <p className="font-medium">{note.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-[var(--muted)]">
                {note.content || 'No content'}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
