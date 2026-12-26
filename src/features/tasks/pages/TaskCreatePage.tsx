import { useNavigate } from 'react-router'
import { useServices } from '@/app/use-services'
import { Card } from '@/components/ui/Card'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { TaskForm } from '@/features/tasks/components/TaskForm'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'

export function TaskCreatePage() {
  const services = useServices()
  const navigate = useNavigate()
  const pushToast = useToastStore((state) => state.push)
  const categoriesState = useAsyncData(() => services.categories.list(), [services])

  if (categoriesState.loading && !categoriesState.data) {
    return <LoadingState label="Loading form" />
  }

  return (
    <div>
      <PageHeader title="New task" description="Saved locally in IndexedDB." />
      <Card>
        <TaskForm
          categories={categoriesState.data ?? []}
          submitLabel="Save task"
          onCancel={() => navigate('/tasks')}
          onSubmit={async (values) => {
            const task = await services.tasks.create(values)
            bumpDataRevision()
            pushToast({ title: 'Task created', tone: 'success' })
            navigate(`/tasks/${task.id}`)
          }}
        />
      </Card>
    </div>
  )
}
