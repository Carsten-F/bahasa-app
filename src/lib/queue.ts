import { addDays } from './date'
import type { CardState } from './srs'

export type ProgressRow = CardState & { card_id: string }

export type KV = { get(): string | null; set(v: string): void }
export type DayDelta = { new: number; reviews: number; seconds: number }

function restore<T>(store: KV | undefined): [string, T][] {
  try { return JSON.parse(store?.get() ?? '[]') } catch { return [] }
}

/** Collects card results; a failed write keeps them (in `store` too, across restarts) so nothing is lost silently. */
export function createSaveQueue(write: (rows: ProgressRow[]) => Promise<void>, store?: KV) {
  const pending = new Map<string, CardState>(restore<CardState>(store))
  const persist = () => store?.set(JSON.stringify([...pending]))
  return {
    push(cardId: string, s: CardState) { pending.set(cardId, s); persist() },
    pending: () => pending.size,
    entries: () => [...pending],
    async flush(): Promise<boolean> {
      if (!pending.size) return true
      const batch = new Map(pending)
      try {
        await write([...batch].map(([card_id, s]) => ({ card_id, ...s })))
      } catch {
        return false
      }
      for (const [id, s] of batch) if (pending.get(id) === s) pending.delete(id)
      persist()
      return true
    },
  }
}

/** Daily-log deltas summed per day, kept until written. */
export function createLogQueue(write: (day: string, d: DayDelta) => Promise<void>, store?: KV) {
  const pending = new Map<string, DayDelta>(restore<DayDelta>(store))
  const persist = () => store?.set(JSON.stringify([...pending]))
  return {
    push(day: string, d: DayDelta) {
      const p = pending.get(day)
      pending.set(day, p ? { new: p.new + d.new, reviews: p.reviews + d.reviews, seconds: p.seconds + d.seconds } : { ...d })
      persist()
    },
    async flush(): Promise<boolean> {
      for (const [day, d] of [...pending]) {
        try { await write(day, d) } catch { return false }
        const cur = pending.get(day)!
        if (cur === d) pending.delete(day)
        else pending.set(day, { new: cur.new - d.new, reviews: cur.reviews - d.reviews, seconds: cur.seconds - d.seconds })
        persist()
      }
      return true
    },
    entries: () => [...pending],
  }
}

/** Consecutive practice days ending today, or yesterday while today is still open. */
export function streak(days: string[], today: string): number {
  const set = new Set(days)
  let day = set.has(today) ? today : addDays(today, -1)
  let n = 0
  while (set.has(day)) { n++; day = addDays(day, -1) }
  return n
}
