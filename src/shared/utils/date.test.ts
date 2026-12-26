import { describe, expect, it } from 'vitest'
import { getGreeting } from '@/shared/utils/date'

describe('getGreeting', () => {
  it('returns a time-of-day greeting', () => {
    expect(getGreeting(new Date('2026-12-26T08:00:00'))).toBe('Good morning')
    expect(getGreeting(new Date('2026-12-26T13:00:00'))).toBe('Good afternoon')
    expect(getGreeting(new Date('2026-12-26T19:00:00'))).toBe('Good evening')
  })
})
