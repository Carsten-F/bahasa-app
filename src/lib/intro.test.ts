import { describe, expect, it } from 'vitest'
import { introCards, introOptions } from './intro'
import { findWarningWords } from './content/validate'

describe('introCards', () => {
  it('builds name and country sentences', () => {
    const cards = introCards({ name: 'Carsten', country: 'de' })
    expect(cards.map(c => c.ms)).toEqual(['Nama saya Carsten.', 'Saya berasal dari Jerman.'])
    expect(cards.map(c => c.id)).toEqual(['intro-name', 'intro-country'])
  })
  it('handles children counts', () => {
    expect(introCards({ name: 'C', children: 2 }).at(-1)?.ms).toBe('Saya ada 2 orang anak.')
    expect(introCards({ name: 'C', children: 0 }).at(-1)?.ms).toBe('Saya belum ada anak.')
  })
  it('trims the name', () => {
    expect(introCards({ name: '  Carsten ' })[0].ms).toBe('Nama saya Carsten.')
  })
  it('skips unknown option ids without throwing', () => {
    expect(introCards({ name: 'C', job: 'does-not-exist' })).toHaveLength(1)
  })
  it('builds city and since-year sentences', () => {
    const ms = introCards({ name: 'C', city: 'Kuala Lumpur', sinceYear: 2025 }).map(c => c.ms)
    expect(ms).toContain('Saya tinggal di Kuala Lumpur.')
    expect(ms).toContain('Saya sudah tinggal di Malaysia sejak 2025.')
  })
  it('returns nothing without a name', () => {
    expect(introCards({ name: ' ' })).toEqual([])
  })
})

describe('intro options', () => {
  it('contain no Indonesian warning words', () => {
    const all = [...introOptions.country, ...introOptions.job, ...introOptions.family].map(o => o.ms).join(' ')
    expect(findWarningWords(all)).toEqual([])
  })
})
