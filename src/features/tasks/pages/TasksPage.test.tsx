import { screen, waitFor } from '@testing-library/react'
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
    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(await screen.findByDisplayValue('Write the report')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(await screen.findByText('Write the report')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'today' })).toHaveAttribute('aria-selected', 'true')
  })

  it('creates a recurring task and starts a timer', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'Study DSA')
    await user.click(await screen.findByRole('button', { name: 'Advanced options' }))
    await user.selectOptions(screen.getByLabelText('Repeat'), 'daily')
    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(await screen.findByRole('heading', { name: 'Edit task' })).toBeInTheDocument()
    expect(await screen.findByDisplayValue('Study DSA')).toBeInTheDocument()
    expect(screen.queryByText('Recurring series')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Advanced options' }))
    expect(screen.queryByLabelText('Repeat')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start timer' }))
    expect(await screen.findByLabelText('Active timer')).toBeInTheDocument()
  })

  it('keeps a previous task timer after starting another task', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'First focus')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    expect(await screen.findByRole('heading', { name: 'Edit task' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    await user.click(await screen.findByRole('link', { name: 'New task' }))
    await user.type(await screen.findByLabelText('Title'), 'Second focus')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    expect(await screen.findByDisplayValue('Second focus')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    await user.click(await screen.findByRole('button', { name: 'Start timer for First focus' }))
    expect(await screen.findByLabelText('Active timer')).toHaveTextContent('First focus')
    await new Promise((resolve) => setTimeout(resolve, 1100))
    await user.click(screen.getByRole('button', { name: 'Pause timer' }))
    await waitFor(() => {
      expect(screen.getByLabelText('Active timer')).toHaveTextContent('Paused')
    })
    const savedClock = screen.getByLabelText('Active timer').textContent?.match(/\d{2}:\d{2}:\d{2}/)?.[0]

    await user.click(screen.getByRole('button', { name: 'Start timer for Second focus' }))
    await waitFor(() => {
      expect(screen.getByLabelText('Active timer')).toHaveTextContent('Second focus')
    })

    await user.click(screen.getByRole('link', { name: 'First focus' }))
    expect(await screen.findByRole('heading', { name: 'Edit task' })).toBeInTheDocument()
    expect(await screen.findByText(/Paused · First focus/)).toBeInTheDocument()
    expect(screen.getAllByText(savedClock ?? '').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: /^Resume$/ }))
    expect(await screen.findByText(/Running · First focus/)).toBeInTheDocument()
  })

  it('hides the floating timer after stop and keeps the task clock', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'Stop overlay')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    expect(await screen.findByRole('heading', { name: 'Edit task' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start timer' }))
    expect(await screen.findByLabelText('Active timer')).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 1100))
    await user.click(screen.getByRole('button', { name: /^Stop$/ }))
    await waitFor(() => {
      expect(screen.queryByLabelText('Active timer')).not.toBeInTheDocument()
    })
    expect(await screen.findByText(/Paused · Stop overlay/)).toBeInTheDocument()
    expect(screen.queryByText('00:00:00')).not.toBeInTheDocument()
  })

  it('stops and clears the timer after the timed task is deleted', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'Timed draft')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    expect(await screen.findByRole('heading', { name: 'Edit task' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start timer' }))
    expect(await screen.findByLabelText('Active timer')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const deleteButtons = await screen.findAllByRole('button', { name: 'Delete' })
    await user.click(deleteButtons[deleteButtons.length - 1]!)
    expect(await screen.findByRole('heading', { name: 'My Tasks' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Active timer')).not.toBeInTheDocument()
  })

  it('lets a repeating task use either an end date or a maximum occurrence count', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.click(await screen.findByRole('button', { name: 'Advanced options' }))
    await user.selectOptions(screen.getByLabelText('Repeat'), 'daily')

    expect(screen.getByLabelText('Ends')).toBeInTheDocument()
    expect(screen.queryByLabelText('End date')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Maximum occurrences')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Ends'), 'onDate')
    expect(screen.getByLabelText('End date')).toBeInTheDocument()
    expect(screen.queryByLabelText('Maximum occurrences')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Ends'), 'afterOccurrences')
    expect(screen.getByLabelText('Maximum occurrences')).toBeInTheDocument()
    expect(screen.queryByLabelText('End date')).not.toBeInTheDocument()
  })

  it('filters tasks by search text', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks/new')

    await user.type(await screen.findByLabelText('Title'), 'Alpha task')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    await screen.findByDisplayValue('Alpha task')

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    await user.click(screen.getByRole('link', { name: 'New task' }))
    await user.type(await screen.findByLabelText('Title'), 'Beta task')
    await user.click(screen.getByRole('button', { name: 'Save task' }))
    await screen.findByDisplayValue('Beta task')

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(await screen.findByText('Alpha task')).toBeInTheDocument()
    expect(screen.getByText('Beta task')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Search tasks'), 'Alpha')
    expect(await screen.findByText('Alpha task')).toBeInTheDocument()
    expect(screen.queryByText('Beta task')).not.toBeInTheDocument()
  })

  it('opens week and month views from the switcher', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/tasks')

    expect(await screen.findByRole('heading', { name: 'My Tasks' })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'week' }))
    expect(screen.getByRole('button', { name: 'Previous week' })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'month' }))
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeInTheDocument()
  })
})
