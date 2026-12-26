import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { setMatchMedia } from '@/test/setup'

describe('MorePage', () => {
  it('opens secondary destinations from the mobile more screen', async () => {
    const user = userEvent.setup()
    setMatchMedia({ desktop: false })
    renderApp('/more')

    await user.click(screen.getByRole('link', { name: 'Notes' }))
    expect(screen.getByRole('heading', { name: 'Notes' })).toBeInTheDocument()
  })
})
