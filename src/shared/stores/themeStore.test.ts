import { describe, expect, it } from 'vitest'
import { applyTheme, resolveTheme } from '@/shared/stores/themeStore'
import { setMatchMedia } from '@/test/setup'

describe('theme helpers', () => {
  it('resolves system theme from the color-scheme media query', () => {
    setMatchMedia({ dark: true })
    expect(resolveTheme('system')).toBe('dark')

    setMatchMedia({ dark: false })
    expect(resolveTheme('system')).toBe('light')
  })

  it('toggles the dark class on the document element', () => {
    applyTheme('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    applyTheme('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
