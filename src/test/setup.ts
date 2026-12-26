import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { getAppServices, resetAppServices } from '@/app/services'

interface MatchMediaController {
  desktop: boolean
  dark: boolean
}

const matchMediaState: MatchMediaController = {
  desktop: false,
  dark: false,
}

function createMediaQueryList(query: string): MediaQueryList {
  const matches =
    (query.includes('min-width: 1024px') && matchMediaState.desktop) ||
    (query.includes('prefers-color-scheme: dark') && matchMediaState.dark)

  return {
    matches,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => createMediaQueryList(query),
})

export function setMatchMedia(state: Partial<MatchMediaController>): void {
  matchMediaState.desktop = state.desktop ?? matchMediaState.desktop
  matchMediaState.dark = state.dark ?? matchMediaState.dark
}

if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
}

if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open')
  }
}

beforeEach(async () => {
  await resetAppServices()
  await getAppServices()
})

afterEach(async () => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  document.documentElement.classList.remove('dark')
  matchMediaState.desktop = false
  matchMediaState.dark = false
  await resetAppServices()
})
