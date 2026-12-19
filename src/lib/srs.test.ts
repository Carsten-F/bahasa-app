import { describe, expect, it } from 'vitest'
import { newCardState, review } from './srs'

describe('review (SM-2)', () => {
  const s0 = newCardState('2026-12-19')

  it('starts new cards at ease 2.5, due today', () => {
    expect(s0).toEqual({ ease: 2.5, interval_days: 0, due_on: '2026-12-19', reps: 0, lapses: 0 })
  })

  it('first correct answer schedules tomorrow', () => {
    expect(review(s0, 'correct', '2026-12-19')).toMatchObject({ interval_days: 1, due_on: '2026-12-20', reps: 1, ease: 2.5 })
  })

  it('second correct answer schedules 6 days', () => {
    const s1 = review(s0, 'correct', '2026-12-19')
    expect(review(s1, 'correct', '2026-12-20')).toMatchObject({ interval_days: 6, due_on: '2026-12-26', reps: 2 })
  })

  it('third correct answer multiplies by ease', () => {
    const s2 = review(review(s0, 'correct', '2026-12-19'), 'correct', '2026-12-20')
    expect(review(s2, 'correct', '2026-12-26').interval_days).toBe(15)
  })

  it('almost lowers ease by 0.14', () => {
    expect(review(s0, 'almost', '2026-12-19').ease).toBeCloseTo(2.36, 5)
  })

  it('wrong resets the card and keeps it due today', () => {
    let s = s0
    for (const d of ['2026-12-19', '2026-12-20', '2026-12-26']) s = review(s, 'correct', d)
    expect(review(s, 'wrong', '2027-01-10')).toMatchObject({ reps: 0, lapses: 1, interval_days: 1, due_on: '2027-01-10' })
    expect(review(s, 'wrong', '2027-01-10').ease).toBeCloseTo(1.96, 5)
  })

  it('never lets ease fall below 1.3', () => {
    let s = s0
    for (let i = 0; i < 10; i++) s = review(s, 'wrong', '2026-12-19')
    expect(s.ease).toBe(1.3)
  })
})
