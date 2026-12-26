import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { NoteForm } from '@/features/notes/components/NoteForm'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'

export function NoteEditPage() {
  const { id } = useParams()
  const services = useServices()
  const navigate = useNavigate()
  const pushToast = useToastStore((state) => state.push)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const noteState = useAsyncData(async () => {
    if (!id) throw new Error('Note id is missing.')
    const [note, tasks] = await Promise.all([
      services.notes.getById(id),
      services.tasks.list(),
    ])
    return { note, tasks }
  }, [services, id])

  if (noteState.loading && !noteState.data) {
    return <LoadingState label="Loading note" />
  }
  if (!noteState.data) {
    return <p className="text-sm text-[var(--danger)]">{noteState.error}</p>
  }

  const { note, tasks } = noteState.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit note"
        actions={
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Delete
          </Button>
        }
      />
      <Card>
        <NoteForm
          tasks={tasks}
          initialNote={note}
          submitLabel="Save note"
          onSubmit={async (values) => {
            await services.notes.update(note.id, values)
            bumpDataRevision()
            pushToast({ title: 'Note updated', tone: 'success' })
          }}
        />
      </Card>
      <Link to="/notes" className="text-sm text-[var(--accent)]">
        Back to notes
      </Link>
      {confirmOpen ? (
        <ConfirmDialog
          open
          title="Delete note?"
          description="This note will be removed from your list."
          confirmLabel="Delete"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            void services.notes.remove(note.id).then(() => {
              bumpDataRevision()
              navigate('/notes')
            })
          }}
        />
      ) : null}
    </div>
  )
}
