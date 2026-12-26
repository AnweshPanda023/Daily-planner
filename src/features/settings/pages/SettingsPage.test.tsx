import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { setMatchMedia } from '@/test/setup'

describe('SettingsPage theme', () => {
  it('applies a dark theme and persists the preference', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: true, dark: false })
    renderApp('/settings')

    await user.click(screen.getByRole('radio', { name: 'Dark' }))

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('momentum-theme')).toContain('dark')
  })
})
