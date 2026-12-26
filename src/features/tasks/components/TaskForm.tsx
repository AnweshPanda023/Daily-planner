import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import type { Category } from '@/domain/entities/category'
import type { Task } from '@/domain/entities/task'
import { nextOccurrenceDate } from '@/domain/services/recurrence'
import { TASK_PRIORITIES } from '@/domain/value-objects/priority'
import {
  CUSTOM_UNITS,
  MONTHLY_MODES,
  RECURRENCE_TYPES,
  WEEKDAY_LABELS,
  type RecurrenceRule,
  type RecurrenceType,
} from '@/domain/value-objects/recurrence'
import { TASK_STATUSES } from '@/domain/value-objects/task-status'
import { Button } from '@/components/ui/Button'
import { Field, fieldControlClassName } from '@/components/ui/Field'
import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/shared/utils/date'
import { defaultTimeZone, todayInTimeZone } from '@/shared/utils/calendar-date'

const REPEAT_CHOICES = [
  'never',
  'daily',
  'weekly',
  'selectedDays',
  'everyNDays',
  'monthly',
  'custom',
] as const
type RepeatChoice = (typeof REPEAT_CHOICES)[number]

const END_CHOICES = ['never', 'onDate', 'afterOccurrences'] as const
type EndChoice = (typeof END_CHOICES)[number]

const taskFormSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required.'),
    description: z.string(),
    categoryId: z.string(),
    priority: z.enum(TASK_PRIORITIES),
    status: z.enum(TASK_STATUSES),
    dueDate: z.string(),
    scheduledDate: z.string(),
    estimatedMinutes: z.string(),
    repeatChoice: z.enum(REPEAT_CHOICES),
    recurrenceType: z.enum(RECURRENCE_TYPES),
    interval: z.string(),
    weekdays: z.array(z.number()),
    monthlyMode: z.enum(MONTHLY_MODES),
    dayOfMonth: z.string(),
    weekday: z.string(),
    weekdayOrdinal: z.string(),
    customUnit: z.enum(CUSTOM_UNITS),
    startDate: z.string(),
    endChoice: z.enum(END_CHOICES),
    endDate: z.string(),
    maxOccurrences: z.string(),
    timezone: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.repeatChoice === 'never') return
    if (values.endChoice === 'onDate') {
      if (!values.endDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['endDate'],
          message: 'Choose an end date.',
        })
      } else if (values.startDate && values.endDate < values.startDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['endDate'],
          message: 'End date cannot be before the start date.',
        })
      }
    }
    if (values.endChoice === 'afterOccurrences') {
      const count = Number(values.maxOccurrences)
      if (!values.maxOccurrences || !Number.isInteger(count) || count < 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['maxOccurrences'],
          message: 'Enter a whole number of at least 1.',
        })
      }
    }
  })

export type TaskFormValues = z.infer<typeof taskFormSchema>

export interface TaskFormSubmitValues {
  title: string
  description?: string
  categoryId?: string
  priority: Task['priority']
  status: Task['status']
  dueDate?: string
  scheduledDate?: string
  estimatedMinutes?: number
  recurrence?: RecurrenceRule
}

interface TaskFormProps {
  categories: Category[]
  initialTask?: Task
  initialRecurrence?: RecurrenceRule
  submitLabel: string
  onSubmit: (values: TaskFormSubmitValues) => Promise<void>
  onCancel?: () => void
}

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

function choiceFromRule(rule: RecurrenceRule | undefined): RepeatChoice {
  if (!rule) return 'never'
  if (rule.type === 'weekdays') return 'selectedDays'
  if (rule.type === 'daily' && rule.interval > 1) return 'everyNDays'
  if (rule.type === 'daily') return 'daily'
  if (rule.type === 'weekly') return 'weekly'
  if (rule.type === 'monthly') return 'monthly'
  return 'custom'
}

function typeFromChoice(choice: RepeatChoice): RecurrenceType {
  if (choice === 'selectedDays') return 'weekdays'
  if (choice === 'everyNDays') return 'daily'
  if (choice === 'never') return 'daily'
  return choice
}

function endChoiceFromRule(rule: RecurrenceRule | undefined): EndChoice {
  if (rule?.endDate) return 'onDate'
  if (rule?.maxOccurrences) return 'afterOccurrences'
  return 'never'
}

export function TaskForm({
  categories,
  initialTask,
  initialRecurrence,
  submitLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const isCreate = !initialTask
  const timezone = initialRecurrence?.timezone ?? defaultTimeZone()
  const today = todayInTimeZone(timezone)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: initialTask?.title ?? '',
      description: initialTask?.description ?? '',
      categoryId: initialTask?.categoryId ?? '',
      priority: initialTask?.priority ?? 'medium',
      status: initialTask?.status ?? 'pending',
      dueDate: toDateTimeLocalValue(initialTask?.dueDate),
      scheduledDate: initialTask?.scheduledDate ?? '',
      estimatedMinutes: initialTask?.estimatedMinutes?.toString() ?? '',
      repeatChoice: choiceFromRule(initialRecurrence),
      recurrenceType: initialRecurrence?.type ?? 'daily',
      interval: String(initialRecurrence?.interval ?? 1),
      weekdays: initialRecurrence?.weekdays ?? [1, 3, 5],
      monthlyMode: initialRecurrence?.monthlyMode ?? 'dayOfMonth',
      dayOfMonth: String(initialRecurrence?.dayOfMonth ?? 1),
      weekday: String(initialRecurrence?.weekday ?? 1),
      weekdayOrdinal: String(initialRecurrence?.weekdayOrdinal ?? 1),
      customUnit: initialRecurrence?.customUnit ?? 'days',
      startDate: initialRecurrence?.startDate ?? initialTask?.scheduledDate ?? today,
      endChoice: endChoiceFromRule(initialRecurrence),
      endDate: initialRecurrence?.endDate ?? '',
      maxOccurrences: initialRecurrence?.maxOccurrences?.toString() ?? '',
      timezone,
    },
  })

  const watched = useWatch({ control }) as TaskFormValues
  const repeatChoice = watched.repeatChoice
  const repeatEnabled = repeatChoice !== 'never'
  const endChoice = watched.endChoice
  const weekdays = watched.weekdays ?? []
  const monthlyMode = watched.monthlyMode

  const nextOccurrence = useMemo(() => {
    if (!repeatEnabled) return undefined
    try {
      return nextOccurrenceDate(buildRule(watched, timezone), today)
    } catch {
      return undefined
    }
  }, [repeatEnabled, timezone, today, watched])

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        const estimated = Number(values.estimatedMinutes)
        await onSubmit({
          title: values.title,
          description: values.description || undefined,
          categoryId: values.categoryId || undefined,
          priority: values.priority,
          status: values.status,
          dueDate: fromDateTimeLocalValue(values.dueDate),
          scheduledDate: values.scheduledDate || undefined,
          estimatedMinutes:
            values.estimatedMinutes && Number.isFinite(estimated) && estimated > 0
              ? estimated
              : undefined,
          recurrence:
            isCreate && values.repeatChoice !== 'never'
              ? buildRule(values, timezone)
              : undefined,
        })
      })}
    >
      <Field label="Title" htmlFor="task-title" error={errors.title?.message}>
        <input
          id="task-title"
          autoComplete="off"
          className={fieldControlClassName}
          {...register('title')}
        />
      </Field>
      <Field label="Description" htmlFor="task-description">
        <textarea
          id="task-description"
          rows={3}
          className={`${fieldControlClassName} py-2`}
          {...register('description')}
        />
      </Field>
      <div className="grid gap-4">
        <Field label="Due date" htmlFor="task-due">
          <input
            id="task-due"
            type="datetime-local"
            className={fieldControlClassName}
            {...register('dueDate')}
          />
        </Field>
        <Field label="Priority" htmlFor="task-priority">
          <select id="task-priority" className={fieldControlClassName} {...register('priority')}>
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Category" htmlFor="task-category">
          <select id="task-category" className={fieldControlClassName} {...register('categoryId')}>
            <option value="">None</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between rounded-xl border border-[var(--border)] px-4 text-sm font-medium"
        aria-expanded={advancedOpen}
        aria-label="Advanced options"
        onClick={() => setAdvancedOpen((open) => !open)}
      >
        Advanced options
        <span className="text-[var(--muted)]" aria-hidden="true">
          {advancedOpen ? 'Hide' : 'Show'}
        </span>
      </button>

      {advancedOpen ? (
        <div className="space-y-4 rounded-2xl border border-[var(--border)] p-4">
          <div className="grid gap-4">
            <Field label="Status" htmlFor="task-status">
              <select id="task-status" className={fieldControlClassName} {...register('status')}>
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Estimated duration (minutes)" htmlFor="task-estimate">
              <input
                id="task-estimate"
                type="number"
                min={1}
                inputMode="numeric"
                className={fieldControlClassName}
                {...register('estimatedMinutes')}
              />
            </Field>
            <Field label="Scheduled date" htmlFor="task-scheduled">
              <input
                id="task-scheduled"
                type="date"
                className={fieldControlClassName}
                {...register('scheduledDate')}
              />
            </Field>
            {isCreate ? (
              <Field label="Repeat" htmlFor="task-repeat">
                <select
                  id="task-repeat"
                  className={fieldControlClassName}
                  {...register('repeatChoice', {
                    onChange: (event) => {
                      const choice = event.target.value as RepeatChoice
                      setValue('recurrenceType', typeFromChoice(choice))
                      if (choice === 'daily') setValue('interval', '1')
                      if (choice === 'everyNDays' && Number(watched.interval) <= 1) {
                        setValue('interval', '2')
                      }
                    },
                  })}
                >
                  <option value="never">Never</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="selectedDays">Selected days</option>
                  <option value="everyNDays">Every N days</option>
                  <option value="monthly">Monthly</option>
                  <option value="custom">Custom</option>
                </select>
              </Field>
            ) : null}
          </div>

          {isCreate && repeatEnabled ? (
            <div className="space-y-4">
              {repeatChoice === 'everyNDays' || repeatChoice === 'custom' || repeatChoice === 'weekly' ? (
                <Field
                  label={repeatChoice === 'everyNDays' ? 'Every N days' : 'Interval'}
                  htmlFor="recurrence-interval"
                >
                  <input
                    id="recurrence-interval"
                    type="number"
                    min={1}
                    className={fieldControlClassName}
                    {...register('interval')}
                  />
                </Field>
              ) : null}
              {repeatChoice === 'custom' ? (
                <Field label="Custom unit" htmlFor="custom-unit">
                  <select id="custom-unit" className={fieldControlClassName} {...register('customUnit')}>
                    <option value="days">Days</option>
                    <option value="weeks">Weeks</option>
                  </select>
                </Field>
              ) : null}
              {repeatChoice === 'monthly' ? (
                <Field label="Monthly pattern" htmlFor="monthly-mode">
                  <select
                    id="monthly-mode"
                    className={fieldControlClassName}
                    {...register('monthlyMode')}
                  >
                    <option value="dayOfMonth">Day of month</option>
                    <option value="weekdayPattern">Weekday pattern</option>
                  </select>
                </Field>
              ) : null}
              {repeatChoice === 'monthly' && monthlyMode === 'dayOfMonth' ? (
                <Field label="Day of month" htmlFor="day-of-month">
                  <input
                    id="day-of-month"
                    type="number"
                    min={1}
                    max={31}
                    className={fieldControlClassName}
                    {...register('dayOfMonth')}
                  />
                </Field>
              ) : null}
              {repeatChoice === 'monthly' && monthlyMode === 'weekdayPattern' ? (
                <>
                  <Field label="Weekday" htmlFor="monthly-weekday">
                    <select
                      id="monthly-weekday"
                      className={fieldControlClassName}
                      {...register('weekday')}
                    >
                      {WEEKDAY_ORDER.map((day) => (
                        <option key={day} value={day}>
                          {WEEKDAY_LABELS[day]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Occurrence" htmlFor="weekday-ordinal">
                    <select
                      id="weekday-ordinal"
                      className={fieldControlClassName}
                      {...register('weekdayOrdinal')}
                    >
                      <option value="1">First</option>
                      <option value="2">Second</option>
                      <option value="3">Third</option>
                      <option value="4">Fourth</option>
                      <option value="-1">Last</option>
                    </select>
                  </Field>
                </>
              ) : null}
              {repeatChoice === 'weekly' ||
              repeatChoice === 'selectedDays' ||
              (repeatChoice === 'custom' && watched.customUnit === 'weeks') ? (
                <fieldset>
                  <legend className="text-sm font-medium">Weekdays</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {WEEKDAY_ORDER.map((day) => {
                      const checked = weekdays.includes(day)
                      return (
                        <label
                          key={day}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-3 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setValue(
                                'weekdays',
                                checked
                                  ? weekdays.filter((value) => value !== day)
                                  : [...weekdays, day],
                              )
                            }}
                          />
                          {WEEKDAY_LABELS[day]}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              ) : null}
              <Field label="Start date" htmlFor="recurrence-start">
                <input
                  id="recurrence-start"
                  type="date"
                  className={fieldControlClassName}
                  {...register('startDate')}
                />
              </Field>
              <Field label="Ends" htmlFor="recurrence-ends">
                <select
                  id="recurrence-ends"
                  className={fieldControlClassName}
                  {...register('endChoice', {
                    onChange: (event) => {
                      const choice = event.target.value as EndChoice
                      if (choice !== 'onDate') setValue('endDate', '')
                      if (choice !== 'afterOccurrences') setValue('maxOccurrences', '')
                    },
                  })}
                >
                  <option value="never">Never</option>
                  <option value="onDate">On date</option>
                  <option value="afterOccurrences">After occurrences</option>
                </select>
              </Field>
              {endChoice === 'onDate' ? (
                <Field
                  label="End date"
                  htmlFor="recurrence-end"
                  error={errors.endDate?.message}
                >
                  <input
                    id="recurrence-end"
                    type="date"
                    className={fieldControlClassName}
                    {...register('endDate')}
                  />
                </Field>
              ) : null}
              {endChoice === 'afterOccurrences' ? (
                <Field
                  label="Maximum occurrences"
                  htmlFor="max-occurrences"
                  error={errors.maxOccurrences?.message}
                >
                  <input
                    id="max-occurrences"
                    type="number"
                    min={1}
                    className={fieldControlClassName}
                    {...register('maxOccurrences')}
                  />
                </Field>
              ) : null}
              <Field label="Timezone" htmlFor="recurrence-timezone">
                <input
                  id="recurrence-timezone"
                  className={fieldControlClassName}
                  {...register('timezone')}
                />
              </Field>
              <p className="text-sm text-[var(--muted)]">
                Next scheduled occurrence: {nextOccurrence ?? 'None in range'}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

function buildRule(values: TaskFormValues, fallbackTimezone: string): RecurrenceRule {
  const choice = values.repeatChoice
  const type = typeFromChoice(choice)
  const interval =
    choice === 'daily'
      ? 1
      : Math.max(1, Number(values.interval) || (choice === 'everyNDays' ? 2 : 1))
  const maxOccurrences =
    values.endChoice === 'afterOccurrences' && values.maxOccurrences
      ? Number(values.maxOccurrences)
      : undefined
  return {
    type,
    interval,
    weekdays: values.weekdays,
    monthlyMode: values.monthlyMode,
    dayOfMonth: Number(values.dayOfMonth) || 1,
    weekday: Number(values.weekday),
    weekdayOrdinal: Number(values.weekdayOrdinal) as RecurrenceRule['weekdayOrdinal'],
    customUnit: values.customUnit,
    startDate: values.startDate,
    endDate: values.endChoice === 'onDate' ? values.endDate || undefined : undefined,
    maxOccurrences:
      maxOccurrences && Number.isFinite(maxOccurrences) ? maxOccurrences : undefined,
    timezone: values.timezone || fallbackTimezone,
  }
}
