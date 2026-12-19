import { describe, expect, it } from 'vitest'
import { buildSession, currentUnit, requeue, type Progress, type Step } from './session'
import type { Card, Unit } from './content/types'
import type { CardState } from './srs'

const card = (id: string): Card => ({ id, ms: id, de: id, emoji: '•', beispiel_ms: id, beispiel_de: id })
const unit = (id: string, n: number, order = 1): Unit => ({
  id, stufe: 1, order, title: id,
  cards: Array.from({ length: n }, (_, i) => card(`${id}-${i}`)),
  roleplay: { title: 'r', lines: [] },
})
const learned = (due_on: string): CardState => ({ ease: 2.5, interval_days: 1, due_on, reps: 1, lapses: 0 })
const today = '2026-12-19'

describe('buildSession', () => {
  it('caps reviews at 20, oldest due first', () => {
    const u = unit('a', 25)
    const progress: Progress = {}
    u.cards.forEach((c, i) => { progress[c.id] = learned(`2026-12-${String(18 - (i % 10)).padStart(2, '0')}`) })
    const steps = buildSession({ units: [u], progress, today, newPerDay: 5, newDoneToday: 0 })
    expect(steps).toHaveLength(20)
    expect(steps[0]).toMatchObject({ cardId: 'a-9' }) // due 2026-12-09, the oldest
  })

  it('introduces new cards with four steps each, starting with intro', () => {
    const steps = buildSession({ units: [unit('a', 10)], progress: {}, today, newPerDay: 5, newDoneToday: 0 })
    expect(steps).toHaveLength(20)
    expect(steps.slice(0, 4).map(s => s.kind)).toEqual(['intro', 'listen-pick', 'speak', 'write'])
  })

  it('adds no new cards once the daily quota is used', () => {
    expect(buildSession({ units: [unit('a', 10)], progress: {}, today, newPerDay: 5, newDoneToday: 5 })).toEqual([])
  })

  it('ends with the roleplay when the last unlearned card of a unit is introduced', () => {
    const u = unit('a', 3)
    const progress: Progress = { 'a-0': learned('2026-12-25'), 'a-1': learned('2026-12-25') }
    const steps = buildSession({ units: [u, unit('b', 3, 2)], progress, today, newPerDay: 5, newDoneToday: 0 })
    expect(steps.at(-1)).toEqual({ kind: 'roleplay', unitId: 'a' })
    expect(steps.filter(s => s.kind === 'intro')).toHaveLength(1)
  })

  it('puts personal intro cards before unit cards', () => {
    const steps = buildSession({ units: [unit('a', 5)], progress: {}, today, newPerDay: 3, newDoneToday: 0, extraCards: [card('intro-name')] })
    expect(steps[0]).toEqual({ kind: 'intro', cardId: 'intro-name' })
  })
})

describe('currentUnit', () => {
  it('returns the first unit with unlearned cards', () => {
    const progress: Progress = { 'a-0': learned(today) }
    expect(currentUnit([unit('a', 1), unit('b', 2, 2)], progress)?.id).toBe('b')
  })
  it('returns null when everything is learned', () => {
    expect(currentUnit([unit('a', 1)], { 'a-0': learned(today) })).toBeNull()
  })
})

describe('requeue', () => {
  it('re-adds a wrong card at the end at most twice', () => {
    const counts = new Map<string, number>()
    let steps: Step[] = [{ kind: 'write', cardId: 'x' }]
    steps = requeue(steps, 0, counts)
    steps = requeue(steps, 1, counts)
    steps = requeue(steps, 2, counts)
    expect(steps).toHaveLength(3)
  })
})
