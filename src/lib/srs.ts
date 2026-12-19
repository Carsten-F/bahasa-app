import { addDays } from './date'

export type Grade = 'correct' | 'almost' | 'wrong'

export type CardState = { ease: number; interval_days: number; due_on: string; reps: number; lapses: number }

const QUALITY: Record<Grade, number> = { correct: 4, almost: 3, wrong: 1 }

export function newCardState(today: string): CardState {
  return { ease: 2.5, interval_days: 0, due_on: today, reps: 0, lapses: 0 }
}

/** Simplified SM-2. A wrong answer stays due today so it comes back in the same session. */
export function review(s: CardState, g: Grade, today: string): CardState {
  const q = QUALITY[g]
  const ease = Math.max(1.3, Math.round((s.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)) * 100) / 100)
  if (g === 'wrong') return { ease, interval_days: 1, due_on: today, reps: 0, lapses: s.lapses + 1 }
  const reps = s.reps + 1
  const interval_days = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(s.interval_days * ease)
  return { ease, interval_days, due_on: addDays(today, interval_days), reps, lapses: s.lapses }
}
