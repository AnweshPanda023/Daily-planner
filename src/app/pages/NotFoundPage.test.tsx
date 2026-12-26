import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'
import { setMatchMedia } from '@/test/setup'

describe('NotFoundPage', () => {
  it('shows a recovery path for unknown routes', () => {
    setMatchMedia({ desktop: true })
    renderApp('/missing-route')

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute(
      'href',
      '/',
    )
  })
})
