import { cardById, units } from './content/index'
import type { Card } from './content/types'
import { localDay } from './date'
import { introCards } from './intro'
import type { Progress } from './session'
import { DEFAULT_SETTINGS, flushAll, loadDays, loadProfile, loadProgress, logQueue, progressQueue, saveProfile, type DayLog, type Profile } from './store'

export const app = $state({
  loading: true,
  error: '',
  progress: {} as Progress,
  profile: { display_name: '', intro: null, settings: DEFAULT_SETTINGS } as Profile,
  days: [] as DayLog[],
})

export const today = () => localDay()

export async function loadAll(): Promise<void> {
  app.loading = true
  app.error = ''
  try {
    await flushAll()
    const [progress, profile, days] = await Promise.all([loadProgress(), loadProfile(), loadDays()])
    // Results not yet on the server win over the server copy.
    for (const [id, s] of progressQueue.entries()) progress[id] = s
    for (const [day, d] of logQueue.entries()) {
      const row = days.find(x => x.day === day)
      if (row) { row.new_count += d.new; row.review_count += d.reviews; row.seconds += d.seconds }
      else days.push({ day, new_count: d.new, review_count: d.reviews, seconds: d.seconds })
    }
    Object.assign(app, { progress, profile, days })
  } catch (e) {
    app.error = e instanceof Error ? e.message : String(e)
  } finally {
    app.loading = false
  }
}

export async function updateProfile(p: Profile): Promise<void> {
  app.profile = p
  await saveProfile(p)
}

export function extraCards(): Card[] {
  return app.profile.intro ? introCards(app.profile.intro) : []
}

export function findCard(id: string): Card | undefined {
  return cardById(id) ?? extraCards().find(c => c.id === id)
}

export function todayLog(): DayLog | undefined {
  return app.days.find(d => d.day === today())
}

export function addTodayLog(delta: { new: number; reviews: number; seconds: number }) {
  const d = todayLog()
  if (d) { d.new_count += delta.new; d.review_count += delta.reviews; d.seconds += delta.seconds }
  else app.days.push({ day: today(), new_count: delta.new, review_count: delta.reviews, seconds: delta.seconds })
}

/** Cards to pick distractors from: same unit first, then everything else. */
export function distractorPool(card: Card): Card[] {
  const unit = units.find(u => u.cards.some(c => c.id === card.id))
  const all = [...extraCards(), ...units.flatMap(u => u.cards)]
  const pool = [...(unit?.cards ?? extraCards()), ...all]
  const seen = new Set([card.id])
  return pool.filter(c => !seen.has(c.id) && c.ms !== card.ms && seen.add(c.id))
}
