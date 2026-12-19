import type { Progress } from './session'
import { newCardState, review, type CardState, type Grade } from './srs'

const RANK: Record<Grade, number> = { correct: 0, almost: 1, wrong: 2 }

/** Collects grades during a lesson; each card gets one SM-2 review with its worst grade. */
export function createResults() {
  const worst = new Map<string, Grade>()
  return {
    record(cardId: string, g: Grade | null) {
      if (!g) return
      const prev = worst.get(cardId)
      if (!prev || RANK[g] > RANK[prev]) worst.set(cardId, g)
    },
    finalize(progress: Progress, today: string) {
      const updates: [string, CardState][] = []
      let newCount = 0
      let reviewCount = 0
      for (const [id, g] of worst) {
        const prev = progress[id]
        if (prev) reviewCount++
        else newCount++
        updates.push([id, review(prev ?? newCardState(today), g, today)])
      }
      return { updates, newCount, reviewCount }
    },
  }
}
