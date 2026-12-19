import { describe, expect, it } from 'vitest'
import { addDays, localDay } from './date'

describe('localDay', () => {
  it('uses the local calendar day in Malaysia (UTC+8), not UTC', () => {
    expect(localDay(new Date('2026-12-18T23:30:00Z'), 480)).toBe('2026-12-19')
  })
  it('keeps the same day before local midnight', () => {
    expect(localDay(new Date('2026-12-19T15:59:00Z'), 480)).toBe('2026-12-19')
  })
})

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })
  it('handles negative offsets', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})
