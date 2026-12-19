import { describe, expect, it } from 'vitest'
import { grade, normalize } from './match'

describe('normalize', () => {
  it('lowercases, strips punctuation and collapses spaces', () => {
    expect(normalize('  Selamat   Pagi!  ')).toBe('selamat pagi')
  })
  it('keeps hyphens inside reduplicated words', () => {
    expect(normalize('Sama-sama.')).toBe('sama-sama')
  })
})

describe('grade', () => {
  it('ignores case and punctuation', () => {
    expect(grade('selamat pagi', ['Selamat pagi!'])).toBe('correct')
  })
  it('treats a small typo as almost', () => {
    expect(grade('selamat pagy', ['Selamat pagi'])).toBe('almost')
  })
  it('rejects a different phrase', () => {
    expect(grade('terima kasih', ['Selamat pagi'])).toBe('wrong')
  })
  it('accepts any alternative', () => {
    expect(grade('khabar baik', ['Baik', 'Khabar baik'])).toBe('correct')
  })
  it('treats empty input as wrong', () => {
    expect(grade('   ', ['Baik'])).toBe('wrong')
  })
})
