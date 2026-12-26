import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { setMatchMedia } from '@/test/setup'

describe('AppLayout navigation', () => {
  it('renders mobile bottom navigation by default', () => {
    setMatchMedia({ desktop: false })
    renderApp('/')

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'More' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument()
  })

  it('renders the desktop sidebar on large screens', () => {
    setMatchMedia({ desktop: true })
    renderApp('/')

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Analytics' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'More' })).not.toBeInTheDocument()
  })

  it('navigates between primary routes', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true })
    renderApp('/')

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Good /)

    await user.click(screen.getByRole('link', { name: 'Tasks' }))
    expect(screen.getByRole('heading', { name: 'My Tasks' })).toBeInTheDocument()
    expect(await screen.findByText('No tasks yet')).toBeInTheDocument()
  })
})
