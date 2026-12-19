import { describe, expect, it } from 'vitest'
import { createResults } from './lesson'
import type { CardState } from './srs'

const today = '2026-12-19'
const known: CardState = { ease: 2.5, interval_days: 6, due_on: today, reps: 2, lapses: 0 }

describe('lesson results', () => {
  it('applies one review per card using the worst grade', () => {
    const r = createResults()
    r.record('new', 'correct'); r.record('new', 'almost'); r.record('new', 'correct')
    const { updates } = r.finalize({}, today)
    expect(updates).toEqual([['new', { ease: 2.36, interval_days: 1, due_on: '2026-12-20', reps: 1, lapses: 0 }]])
  })

  it('a wrong answer wins over later correct ones', () => {
    const r = createResults()
    r.record('k', 'wrong'); r.record('k', 'correct')
    expect(r.finalize({ k: known }, today).updates[0][1]).toMatchObject({ reps: 0, lapses: 1, due_on: today })
  })

  it('counts new and review cards separately', () => {
    const r = createResults()
    r.record('new', 'correct'); r.record('k', 'correct')
    expect(r.finalize({ k: known }, today)).toMatchObject({ newCount: 1, reviewCount: 1 })
  })

  it('ignores unscored steps', () => {
    const r = createResults()
    r.record('x', null)
    expect(r.finalize({}, today).updates).toEqual([])
  })
})
