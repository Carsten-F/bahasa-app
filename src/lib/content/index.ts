import type { Card, Unit } from './types'

const modules = import.meta.glob<Unit>('../../../content/stufe*/*.json', { eager: true, import: 'default' })

export const units: Unit[] = Object.values(modules).sort((a, b) => a.stufe - b.stufe || a.order - b.order)

const byId = new Map<string, Card>(units.flatMap(u => u.cards.map(c => [c.id, c] as const)))

export function cardById(id: string): Card | undefined {
  return byId.get(id)
}

export function unitOfCard(id: string): Unit | undefined {
  return units.find(u => u.cards.some(c => c.id === id))
}
