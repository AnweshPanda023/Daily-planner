import { useState } from 'react'
import { Link } from 'react-router'
import { useServices } from '@/app/use-services'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { LoadingState } from '@/components/ui/LoadingState'
import { PageHeader } from '@/components/ui/PageHeader'
import { HabitForm } from '@/features/habits/components/HabitForm'
import { useAsyncData } from '@/shared/hooks/useAsyncData'
import { bumpDataRevision } from '@/shared/stores/dataRevisionStore'
import { useToastStore } from '@/shared/stores/toastStore'
import { todayLocalDate } from '@/shared/utils/today'

export function HabitsPage() {
  const services = useServices()
  const today = todayLocalDate()
  const pushToast = useToastStore((state) => state.push)
  const [formKey, setFormKey] = useState(0)
  const habitsState = useAsyncData(
    () => services.habits.listWithStats(today),
    [services, today],
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habits"
        description="Track daily and weekly routines with local completion history."
      />
      <Card>
        <HabitForm
          key={formKey}
          submitLabel="Add habit"
          onSubmit={async (draft) => {
            try {
              await services.habits.create(draft)
              setFormKey((value) => value + 1)
              bumpDataRevision()
              pushToast({ title: 'Habit created', tone: 'success' })
            } catch (error) {
              pushToast({
                title: 'Could not create habit',
                description: error instanceof Error ? error.message : undefined,
                tone: 'error',
              })
            }
          }}
        />
      </Card>
      {habitsState.loading ? <LoadingState label="Loading habits" /> : null}
      {habitsState.error ? (
        <p className="text-sm text-[var(--danger)]">{habitsState.error}</p>
      ) : null}
      {!habitsState.loading && (habitsState.data?.length ?? 0) === 0 ? (
        <EmptyState
          title="No habits yet"
          description="Add a habit to start a streak. Completions are stored per day."
        />
      ) : null}
      <ul className="space-y-3">
        {(habitsState.data ?? []).map((item) => (
          <li key={item.habit.id}>
            <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Link to={`/habits/${item.habit.id}`} className="font-medium hover:underline">
                  {item.habit.name}
                </Link>
                <p className="text-sm text-[var(--muted)]">
                  {item.habit.frequency} · streak {item.streak}
                </p>
              </div>
              <Button
                variant={item.completedToday ? 'secondary' : 'primary'}
                onClick={() => {
                  const action = item.completedToday
                    ? services.habits.uncomplete(item.habit.id, today)
                    : services.habits.complete(item.habit.id, today)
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
                {item.completedToday ? 'Completed today' : 'Mark complete'}
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
