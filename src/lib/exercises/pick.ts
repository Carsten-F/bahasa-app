import type { Card } from '../content/types'

export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** The card plus up to three distractors with different German meanings, shuffled. */
export function choicesFor(card: Card, pool: Card[], n = 4): Card[] {
  const seen = new Set([card.de])
  const others = pool.filter(c => !seen.has(c.de) && seen.add(c.de))
  return shuffle([card, ...shuffle(others.slice(0, 8)).slice(0, n - 1)])
}
