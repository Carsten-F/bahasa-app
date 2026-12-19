import { describe, expect, it } from 'vitest'
import { createSaveQueue, streak, type ProgressRow } from './queue'
import type { CardState } from './srs'

const s = (due_on: string): CardState => ({ ease: 2.5, interval_days: 1, due_on, reps: 1, lapses: 0 })

describe('createSaveQueue', () => {
  it('keeps rows when a write fails and sends them on the next flush', async () => {
    let fail = true
    const written: ProgressRow[][] = []
    const q = createSaveQueue(async rows => { if (fail) throw new Error('offline'); written.push(rows) })
    q.push('a', s('2026-12-20'))
    expect(await q.flush()).toBe(false)
    expect(q.pending()).toBe(1)
    fail = false
    expect(await q.flush()).toBe(true)
    expect(q.pending()).toBe(0)
    expect(written[0]).toEqual([{ card_id: 'a', ...s('2026-12-20') }])
  })

  it('writes only the latest state of a card', async () => {
    const written: ProgressRow[][] = []
    const q = createSaveQueue(async rows => { written.push(rows) })
    q.push('a', s('2026-12-20'))
    q.push('a', s('2026-12-26'))
    await q.flush()
    expect(written).toEqual([[{ card_id: 'a', ...s('2026-12-26') }]])
  })

  it('treats an empty queue as saved', async () => {
    expect(await createSaveQueue(async () => { throw new Error('x') }).flush()).toBe(true)
  })
})

describe('streak', () => {
  const days = ['2026-12-17', '2026-12-18', '2026-12-19']
  it('counts consecutive days up to today', () => expect(streak(days, '2026-12-19')).toBe(3))
  it('keeps the streak while today is still open', () => expect(streak(days, '2026-12-20')).toBe(3))
  it('resets after a missed day', () => expect(streak(days, '2026-12-21')).toBe(0))
  it('ignores gaps further back', () => expect(streak(['2026-12-10', '2026-12-18', '2026-12-19'], '2026-12-19')).toBe(2))
})
