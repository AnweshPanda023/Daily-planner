import { useNavigate } from 'react-router'
import { useServices } from '@/app/use-services'
import { Card } from '@/components/ui/Card'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { NoteForm } from '@/features/notes/components/NoteForm'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'

export function NoteCreatePage() {
  const services = useServices()
  const navigate = useNavigate()
  const pushToast = useToastStore((state) => state.push)
  const tasksState = useAsyncData(() => services.tasks.list(), [services])

  if (tasksState.loading && !tasksState.data) {
    return <LoadingState label="Loading form" />
  }

  return (
    <div>
      <PageHeader title="New note" description="Saved locally in IndexedDB." />
      <Card>
        <NoteForm
          tasks={tasksState.data ?? []}
          submitLabel="Create note"
          onSubmit={async (values) => {
            const note = await services.notes.create(values)
            bumpDataRevision()
            pushToast({ title: 'Note created', tone: 'success' })
            navigate(`/notes/${note.id}`)
          }}
        />
      </Card>
    </div>
  )
}
