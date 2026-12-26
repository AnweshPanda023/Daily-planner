import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { setMatchMedia } from '@/test/setup'

describe('Tasks UI', () => {
  it('creates a task and shows it in the list', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'Write the report')
    await user.click(screen.getByRole('button', { name: 'Create task' }))

    expect(await screen.findByDisplayValue('Write the report')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(await screen.findByText('Write the report')).toBeInTheDocument()
  })

  it('filters tasks by search text', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'Alpha task')
    await user.click(screen.getByRole('button', { name: 'Create task' }))
    await screen.findByDisplayValue('Alpha task')

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    await user.click(screen.getByRole('link', { name: 'New task' }))
    await user.type(await screen.findByLabelText('Title'), 'Beta task')
    await user.click(screen.getByRole('button', { name: 'Create task' }))
    await screen.findByDisplayValue('Beta task')

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(await screen.findByText('Alpha task')).toBeInTheDocument()
    expect(screen.getByText('Beta task')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Search tasks'), 'Alpha')
    expect(await screen.findByText('Alpha task')).toBeInTheDocument()
    expect(screen.queryByText('Beta task')).not.toBeInTheDocument()
  })
})

