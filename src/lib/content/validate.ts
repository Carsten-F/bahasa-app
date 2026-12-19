import type { Unit } from './types'

// Indonesian forms that should never appear in Malaysian Malay content.
export const WARNING_WORDS = ['kamu', 'uang', 'mobil', 'kantor', 'sepatu', 'gimana', 'nggak', 'enggak', 'sih', 'banget']

export function findWarningWords(text: string): string[] {
  const words = text.toLowerCase().split(/[^a-z-]+/)
  return WARNING_WORDS.filter(w => words.includes(w))
}

export function validateUnits(units: Unit[]): string[] {
  const errors: string[] = []
  const seen = new Map<string, string>()
  const checkText = (where: string, text: string) =>
    findWarningWords(text).forEach(w => errors.push(`${where}: indonesisches Wort "${w}"`))

  for (const u of units) {
    for (const c of u.cards) {
      const where = `${u.id}/${c.id}`
      if (seen.has(c.id)) errors.push(`${where}: doppelte ID ${c.id} (auch in ${seen.get(c.id)})`)
      seen.set(c.id, u.id)
      if (!c.ms?.trim()) errors.push(`${where}: ms fehlt`)
      if (!c.de?.trim()) errors.push(`${where}: de fehlt`)
      checkText(where, [c.ms, c.beispiel_ms, ...(c.alt ?? [])].join(' '))
    }
    u.roleplay.lines.forEach((l, i) => {
      const where = `${u.id}/rollenspiel#${i}`
      checkText(where, [l.ms, ...(l.choices ?? []).map(c => c.ms)].join(' '))
      if (l.speaker === 'user' && l.choices && l.choices.filter(c => c.correct).length !== 1)
        errors.push(`${where}: braucht genau eine richtige Auswahl`)
    })
  }
  return errors
}
