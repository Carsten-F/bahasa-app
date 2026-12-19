import type { Card } from './content/types'
import options from '../../content/intro-options.json'

export type IntroFacts = {
  name: string
  country?: string
  job?: string
  family?: string
  children?: number
  city?: string
  sinceYear?: number
}
export type IntroOption = { id: string; de: string; ms: string }

export const introOptions: { country: IntroOption[]; job: IntroOption[]; family: IntroOption[] } = options

const card = (key: string, ms: string, de: string): Card =>
  ({ id: `intro-${key}`, ms, de, emoji: '🙋', beispiel_ms: ms, beispiel_de: de, tags: ['intro'] })

/** Personal introduction sentences. Only names, places and numbers are free text; the rest is prewritten Malay. */
export function introCards(f: IntroFacts): Card[] {
  const name = f.name.trim()
  if (!name) return []
  const cards = [card('name', `Nama saya ${name}.`, `Ich heiße ${name}.`)]
  const country = introOptions.country.find(o => o.id === f.country)
  if (country) cards.push(card('country', `Saya berasal dari ${country.ms}.`, `Ich komme aus ${country.de}.`))
  const job = introOptions.job.find(o => o.id === f.job)
  if (job) cards.push(card('job', job.ms, job.de))
  const family = introOptions.family.find(o => o.id === f.family)
  if (family) cards.push(card('family', family.ms, family.de))
  const city = f.city?.trim()
  if (city) cards.push(card('city', `Saya tinggal di ${city}.`, `Ich wohne in ${city}.`))
  if (f.sinceYear) cards.push(card('since', `Saya sudah tinggal di Malaysia sejak ${f.sinceYear}.`, `Ich lebe seit ${f.sinceYear} in Malaysia.`))
  if (f.children !== undefined && f.children >= 0)
    cards.push(f.children === 0
      ? card('children', 'Saya belum ada anak.', 'Ich habe noch keine Kinder.')
      : card('children', `Saya ada ${f.children} orang anak.`, `Ich habe ${f.children} Kind${f.children === 1 ? '' : 'er'}.`))
  return cards
}
