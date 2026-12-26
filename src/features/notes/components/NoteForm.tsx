import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import type { Note } from '@/domain/entities/note'
import type { Task } from '@/domain/entities/task'
import { Button } from '@/components/ui/Button'
import { Field, fieldControlClassName } from '@/components/ui/Field'

const noteFormSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  content: z.string(),
  linkedTaskId: z.string(),
})

type NoteFormValues = z.infer<typeof noteFormSchema>

interface NoteFormProps {
  tasks: Task[]
  initialNote?: Note
  submitLabel: string
  onSubmit: (values: {
    title: string
    content: string
    linkedTaskId?: string
  }) => Promise<void>
}

export function NoteForm({
  tasks,
  initialNote,
  submitLabel,
  onSubmit,
}: NoteFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: {
      title: initialNote?.title ?? '',
      content: initialNote?.content ?? '',
      linkedTaskId: initialNote?.linkedTaskId ?? '',
    },
  })

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
          title: values.title,
          content: values.content,
          linkedTaskId: values.linkedTaskId || undefined,
        })
      })}
    >
      <Field label="Title" htmlFor="note-title" error={errors.title?.message}>
        <input id="note-title" className={fieldControlClassName} {...register('title')} />
      </Field>
      <Field label="Content" htmlFor="note-content">
        <textarea
          id="note-content"
          rows={8}
          className={`${fieldControlClassName} py-2`}
          {...register('content')}
        />
      </Field>
      <Field label="Linked task" htmlFor="note-task">
        <select id="note-task" className={fieldControlClassName} {...register('linkedTaskId')}>
          <option value="">None</option>
          {tasks.map((task) => (
            <option key={task.id} value={task.id}>
              {task.title}
            </option>
          ))}
        </select>
      </Field>
      <Button type="submit" disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  )
}
