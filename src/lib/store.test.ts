import { describe, expect, it } from 'vitest'
import { createLogQueue, createSaveQueue, streak, type ProgressRow } from './queue'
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

function memStore() {
  let v: string | null = null
  return { get: () => v, set: (x: string) => { v = x } }
}
const st = { ease: 2.5, interval_days: 1, due_on: '2026-12-20', reps: 1, lapses: 0 }

describe('persisted save queue', () => {
  it('restores unsaved rows after a restart and lists them', async () => {
    const store = memStore()
    const q1 = createSaveQueue(async () => { throw new Error('offline') }, store)
    q1.push('a', st)
    expect(await q1.flush()).toBe(false)
    const written: ProgressRow[][] = []
    const q2 = createSaveQueue(async rows => { written.push(rows) }, store)
    expect(q2.pending()).toBe(1)
    expect(q2.entries()).toEqual([['a', st]])
    expect(await q2.flush()).toBe(true)
    expect(written[0]).toEqual([{ card_id: 'a', ...st }])
    expect(createSaveQueue(async () => {}, store).pending()).toBe(0)
  })
  it('ignores a corrupt stored value', () => {
    expect(createSaveQueue(async () => {}, { get: () => '{nope', set: () => {} }).pending()).toBe(0)
  })
})

describe('createLogQueue', () => {
  it('sums deltas per day, keeps them on failure and survives a restart', async () => {
    const store = memStore()
    const q1 = createLogQueue(async () => { throw new Error('offline') }, store)
    q1.push('2026-12-20', { new: 3, reviews: 2, seconds: 60 })
    q1.push('2026-12-20', { new: 1, reviews: 0, seconds: 30 })
    expect(await q1.flush()).toBe(false)
    const calls: unknown[] = []
    const q2 = createLogQueue(async (day, d) => { calls.push([day, d]) }, store)
    expect(await q2.flush()).toBe(true)
    expect(calls).toEqual([['2026-12-20', { new: 4, reviews: 2, seconds: 90 }]])
    expect(await q2.flush()).toBe(true)
    expect(calls.length).toBe(1)
  })
})

describe('streak', () => {
  const days = ['2026-12-17', '2026-12-18', '2026-12-19']
  it('counts consecutive days up to today', () => expect(streak(days, '2026-12-19')).toBe(3))
  it('keeps the streak while today is still open', () => expect(streak(days, '2026-12-20')).toBe(3))
  it('resets after a missed day', () => expect(streak(days, '2026-12-21')).toBe(0))
  it('ignores gaps further back', () => expect(streak(['2026-12-10', '2026-12-18', '2026-12-19'], '2026-12-19')).toBe(2))
})

describe('createLogQueue during a write', () => {
  it('keeps a delta pushed while an earlier one is being written', async () => {
    const calls: unknown[] = []
    let q!: ReturnType<typeof createLogQueue>
    q = createLogQueue(async (day, d) => {
      calls.push([day, { ...d }])
      if (calls.length === 1) q.push('2026-12-20', { new: 1, reviews: 1, seconds: 10 })
    })
    q.push('2026-12-20', { new: 2, reviews: 0, seconds: 20 })
    expect(await q.flush()).toBe(true)
    expect(await q.flush()).toBe(true)
    expect(calls).toEqual([
      ['2026-12-20', { new: 2, reviews: 0, seconds: 20 }],
      ['2026-12-20', { new: 1, reviews: 1, seconds: 10 }],
    ])
  })
})
