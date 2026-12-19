import { addDays } from './date'
import type { CardState } from './srs'

export type ProgressRow = CardState & { card_id: string }

/** Collects card results; a failed write keeps them for the next flush so nothing is lost silently. */
export function createSaveQueue(write: (rows: ProgressRow[]) => Promise<void>) {
  const pending = new Map<string, CardState>()
  return {
    push(cardId: string, s: CardState) { pending.set(cardId, s) },
    pending: () => pending.size,
    async flush(): Promise<boolean> {
      if (!pending.size) return true
      const batch = new Map(pending)
      try {
        await write([...batch].map(([card_id, s]) => ({ card_id, ...s })))
      } catch {
        return false
      }
      for (const [id, s] of batch) if (pending.get(id) === s) pending.delete(id)
      return true
    },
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
