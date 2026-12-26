import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { HabitForm } from '@/features/habits/components/HabitForm'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'
import { todayLocalDate } from '@/shared/utils/today'

export function HabitDetailPage() {
  const { id } = useParams()
  const services = useServices()
  const navigate = useNavigate()
  const pushToast = useToastStore((state) => state.push)
  const today = todayLocalDate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const habitState = useAsyncData(async () => {
    if (!id) throw new Error('Habit id is missing.')
    return services.habits.getStats(id, today)
  }, [services, id, today])

  if (habitState.loading && !habitState.data) {
    return <LoadingState label="Loading habit" />
  }
  if (!habitState.data) {
    return <p className="text-sm text-[var(--danger)]">{habitState.error}</p>
  }

  const { habit, streak, history, completedToday } = habitState.data

  return (
    <div className="space-y-6">
      <PageHeader
        title={habit.name}
        description={habit.description ?? `${habit.frequency} habit`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant={completedToday ? 'secondary' : 'primary'}
              onClick={() => {
                const action = completedToday
                  ? services.habits.uncomplete(habit.id, today)
                  : services.habits.complete(habit.id, today)
                void action
                  .then(() => bumpDataRevision())
                  .catch((error: unknown) => {
                    pushToast({
                      title: 'Could not update habit',
                      description:
                        error instanceof Error ? error.message : undefined,
                      tone: 'error',
                    })
                  })
              }}
            >
              {completedToday ? 'Completed today' : 'Mark complete'}
            </Button>
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Archive
            </Button>
          </div>
        }
      />
      <Card>
        <p className="text-sm text-[var(--muted)]">Current streak</p>
        <p className="mt-2 text-3xl font-semibold">{streak}</p>
      </Card>
      <Card>
        <h2 className="mb-4 text-sm font-semibold">Edit habit</h2>
        <HabitForm
          key={habit.updatedAt}
          initialHabit={habit}
          submitLabel="Save habit"
          onSubmit={async (draft) => {
            try {
              await services.habits.update(habit.id, draft)
              bumpDataRevision()
              pushToast({ title: 'Habit updated', tone: 'success' })
            } catch (error) {
              pushToast({
                title: 'Could not update habit',
                description: error instanceof Error ? error.message : undefined,
                tone: 'error',
              })
            }
          }}
        />
      </Card>
      <Card>
        <h2 className="text-sm font-semibold">Completion history</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">No completions yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {history.map((log) => (
              <li key={log.id} className="flex justify-between text-sm">
                <span>{log.date}</span>
                <span>{log.completed ? 'Completed' : 'Incomplete'}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Link to="/habits" className="text-sm text-[var(--accent)]">
        Back to habits
      </Link>
      {confirmOpen ? (
        <ConfirmDialog
          open
          title="Archive habit?"
          description="The habit will leave your active list. Completion history stays on this device."
          confirmLabel="Archive"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            void services.habits.archive(habit.id).then(() => {
              bumpDataRevision()
              pushToast({ title: 'Habit archived', tone: 'success' })
              navigate('/habits')
            })
          }}
        />
      ) : null}
    </div>
  )
}
