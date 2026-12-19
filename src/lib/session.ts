import type { Card, Unit } from './content/types'
import type { CardState } from './srs'

export type ExerciseKind = 'intro' | 'listen-pick' | 'speak' | 'write' | 'recall'
export type Step = { kind: ExerciseKind; cardId: string } | { kind: 'roleplay'; unitId: string }
export type Progress = Record<string, CardState>

export const MAX_REVIEWS = 20
const REVIEW_KINDS: ExerciseKind[] = ['listen-pick', 'recall', 'write', 'speak']
const NEW_KINDS: ExerciseKind[] = ['intro', 'listen-pick', 'speak', 'write']
const MAX_REQUEUE = 2

export function currentUnit(units: Unit[], progress: Progress): Unit | null {
  return units.find(u => u.cards.some(c => !progress[c.id])) ?? null
}

export function buildSession(p: {
  units: Unit[]; progress: Progress; today: string; newPerDay: number; newDoneToday: number; extraCards?: Card[]
}): Step[] {
  const due = Object.entries(p.progress)
    .filter(([, s]) => s.due_on <= p.today)
    .sort(([, a], [, b]) => a.due_on.localeCompare(b.due_on))
    .slice(0, MAX_REVIEWS)
  const steps: Step[] = due.map(([cardId], i) => ({ kind: REVIEW_KINDS[i % REVIEW_KINDS.length], cardId }))

  const quota = Math.max(0, p.newPerDay - p.newDoneToday)
  const unit = currentUnit(p.units, p.progress)
  const candidates = [...(p.extraCards ?? []), ...(unit?.cards ?? [])].filter(c => !p.progress[c.id])
  const fresh = candidates.slice(0, quota)
  for (const c of fresh) for (const kind of NEW_KINDS) steps.push({ kind, cardId: c.id })

  if (unit && fresh.length && unit.cards.every(c => p.progress[c.id] || fresh.includes(c)))
    steps.push({ kind: 'roleplay', unitId: unit.id })
  return steps
}

/** Append a wrongly answered step again at the end, at most twice per card. */
export function requeue(steps: Step[], index: number, counts: Map<string, number>): Step[] {
  const s = steps[index]
  if (!('cardId' in s)) return steps
  const n = counts.get(s.cardId) ?? 0
  if (n >= MAX_REQUEUE) return steps
  counts.set(s.cardId, n + 1)
  return [...steps, s]
}
