import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Category } from '@/domain/entities/category'
import type { Task } from '@/domain/entities/task'
import { TASK_PRIORITIES } from '@/domain/value-objects/priority'
import { TASK_STATUSES } from '@/domain/value-objects/task-status'
import { Button } from '@/components/ui/Button'
import { Field, fieldControlClassName } from '@/components/ui/Field'
import {
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/shared/utils/date'

const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  description: z.string(),
  categoryId: z.string(),
  priority: z.enum(TASK_PRIORITIES),
  status: z.enum(TASK_STATUSES),
  dueDate: z.string(),
  scheduledDate: z.string(),
})

export type TaskFormValues = z.infer<typeof taskFormSchema>

interface TaskFormProps {
  categories: Category[]
  initialTask?: Task
  submitLabel: string
  onSubmit: (values: {
    title: string
    description?: string
    categoryId?: string
    priority: Task['priority']
    status: Task['status']
    dueDate?: string
    scheduledDate?: string
  }) => Promise<void>
}

export function TaskForm({
  categories,
  initialTask,
  submitLabel,
  onSubmit,
}: TaskFormProps) {
  const {
    register,
    handleSubmit,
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
    },
  })

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
          title: values.title,
          description: values.description || undefined,
          categoryId: values.categoryId || undefined,
          priority: values.priority,
          status: values.status,
          dueDate: fromDateTimeLocalValue(values.dueDate),
          scheduledDate: values.scheduledDate || undefined,
        })
      })}
    >
      <Field label="Title" htmlFor="task-title" error={errors.title?.message}>
        <input id="task-title" className={fieldControlClassName} {...register('title')} />
      </Field>
      <Field label="Description" htmlFor="task-description">
        <textarea
          id="task-description"
          rows={4}
          className={`${fieldControlClassName} py-2`}
          {...register('description')}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Priority" htmlFor="task-priority">
          <select id="task-priority" className={fieldControlClassName} {...register('priority')}>
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status" htmlFor="task-status">
          <select id="task-status" className={fieldControlClassName} {...register('status')}>
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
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
        <Field label="Scheduled date" htmlFor="task-scheduled">
          <input
            id="task-scheduled"
            type="date"
            className={fieldControlClassName}
            {...register('scheduledDate')}
          />
        </Field>
        <Field label="Due date" htmlFor="task-due">
          <input
            id="task-due"
            type="datetime-local"
            className={fieldControlClassName}
            {...register('dueDate')}
          />
        </Field>
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
