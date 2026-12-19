import { describe, expect, it } from 'vitest'
import { validateUnits } from './validate'
import { units } from './index'
import type { Card, Unit } from './types'

const card = (id: string, extra: Partial<Card> = {}): Card => ({
  id, ms: 'Selamat pagi', de: 'Guten Morgen', emoji: '🌅',
  beispiel_ms: 'Selamat pagi, encik.', beispiel_de: 'Guten Morgen, mein Herr.', ...extra,
})
const unit = (id: string, cards: Card[], roleplay: Unit['roleplay'] = { title: 'x', lines: [] }): Unit =>
  ({ id, stufe: 1, order: 1, title: id, cards, roleplay })

describe('validateUnits', () => {
  it('accepts the real content', () => {
    expect(units.length).toBeGreaterThan(0)
    expect(validateUnits(units)).toEqual([])
  })

  it('reports a duplicate card id across units', () => {
    const errs = validateUnits([unit('a', [card('dup')]), unit('b', [card('dup')])])
    expect(errs.some(e => e.includes('dup'))).toBe(true)
  })

  it('reports empty ms or de', () => {
    expect(validateUnits([unit('a', [card('x', { ms: '' })])]).length).toBeGreaterThan(0)
    expect(validateUnits([unit('a', [card('y', { de: ' ' })])]).length).toBeGreaterThan(0)
  })

  it('reports Indonesian warning words as whole words', () => {
    const errs = validateUnits([unit('a', [card('x', { beispiel_ms: 'Kamu mau ke mana?' })])])
    expect(errs.some(e => e.includes('kamu'))).toBe(true)
    // "kamus" (dictionary) must not trigger "kamu"
    expect(validateUnits([unit('a', [card('z', { beispiel_ms: 'Ini kamus saya.' })])])).toEqual([])
  })

  it('checks roleplay text for warning words', () => {
    const errs = validateUnits([unit('a', [card('x')], {
      title: 'r', lines: [{ speaker: 'app', ms: 'Uang saya habis.', de: '...' }],
    })])
    expect(errs.some(e => e.includes('uang'))).toBe(true)
  })

  it('requires exactly one correct choice on user lines', () => {
    const errs = validateUnits([unit('a', [card('x')], {
      title: 'r', lines: [{ speaker: 'user', ms: 'Baik', de: 'Gut', choices: [
        { ms: 'Baik', de: 'Gut', correct: true }, { ms: 'Ya', de: 'Ja', correct: true },
      ] }],
    })])
    expect(errs.length).toBeGreaterThan(0)
  })
})
