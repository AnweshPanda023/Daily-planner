import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, fieldControlClassName } from '@/components/ui/Field'
import type { Habit, HabitDraft } from '@/domain/entities/habit'
import type { HabitFrequency } from '@/domain/value-objects/habit-frequency'

interface HabitFormProps {
  initialHabit?: Habit
  submitLabel: string
  onSubmit: (draft: HabitDraft) => Promise<void>
}

export function HabitForm({
  initialHabit,
  submitLabel,
  onSubmit,
}: HabitFormProps) {
  const [name, setName] = useState(initialHabit?.name ?? '')
  const [description, setDescription] = useState(initialHabit?.description ?? '')
  const [frequency, setFrequency] = useState<HabitFrequency>(
    initialHabit?.frequency ?? 'daily',
  )
  const [targetDays, setTargetDays] = useState(initialHabit?.targetDays ?? 3)
  const [submitting, setSubmitting] = useState(false)

  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault()
        setSubmitting(true)
        void onSubmit({
          name,
          description,
          frequency,
          targetDays: frequency === 'daily' ? 1 : targetDays,
        }).finally(() => {
          setSubmitting(false)
        })
      }}
    >
      <Field label="Habit name" htmlFor="habit-name">
        <input
          id="habit-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={fieldControlClassName}
        />
      </Field>
      <Field label="Frequency" htmlFor="habit-frequency">
        <select
          id="habit-frequency"
          value={frequency}
          onChange={(event) =>
            setFrequency(event.target.value as HabitFrequency)
          }
          className={fieldControlClassName}
        >
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>
      </Field>
      <Field label="Weekly target" htmlFor="habit-target">
        <input
          id="habit-target"
          type="number"
          min={1}
          max={7}
          disabled={frequency === 'daily'}
          value={frequency === 'daily' ? 1 : targetDays}
          onChange={(event) => setTargetDays(Number(event.target.value))}
          className={fieldControlClassName}
        />
      </Field>
      <Field label="Description" htmlFor="habit-description">
        <input
          id="habit-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={fieldControlClassName}
        />
      </Field>
      <div className="md:col-span-2">
        <Button type="submit" disabled={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
