import { supabase } from './supabase'
import { createLogQueue, createSaveQueue, type DayDelta, type KV, type ProgressRow } from './queue'
import type { IntroFacts } from './intro'
import type { Progress } from './session'

export { createLogQueue, createSaveQueue, streak, type ProgressRow } from './queue'

export type Settings = { newPerDay: 3 | 5 | 8; slowSpeech: boolean }
export type Profile = { display_name: string; intro: IntroFacts | null; settings: Settings }
export type DayLog = { day: string; new_count: number; review_count: number; seconds: number }

export const DEFAULT_SETTINGS: Settings = { newPerDay: 5, slowSpeech: false }

function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

export async function loadProgress(): Promise<Progress> {
  const rows = check(await supabase.from('card_progress').select('card_id, ease, interval_days, due_on, reps, lapses'))
  return Object.fromEntries((rows ?? []).map(({ card_id, ...s }) => [card_id, s]))
}

export async function loadProfile(): Promise<Profile> {
  const row = check(await supabase.from('profiles').select('display_name, intro, settings').maybeSingle())
  return row
    ? { display_name: row.display_name, intro: row.intro, settings: { ...DEFAULT_SETTINGS, ...row.settings } }
    : { display_name: '', intro: null, settings: DEFAULT_SETTINGS }
}

export async function saveProfile(p: Profile): Promise<void> {
  check(await supabase.from('profiles').upsert({ ...p, updated_at: new Date().toISOString() }))
}

export async function writeProgress(rows: ProgressRow[]): Promise<void> {
  const now = new Date().toISOString()
  check(await supabase.from('card_progress').upsert(rows.map(r => ({ ...r, updated_at: now }))))
}

// shortcut: one device-wide queue, not per account; fine for a single learner, key it by user id if accounts are shared.
const kv = (key: string): KV => ({
  get: () => (typeof localStorage === 'undefined' ? null : localStorage.getItem(key)),
  set: v => { try { localStorage.setItem(key, v) } catch { /* storage full or blocked: memory queue still works */ } },
})

export async function logDay(day: string, delta: DayDelta): Promise<void> {
  check(await supabase.rpc('log_day', { p_day: day, p_new: delta.new, p_reviews: delta.reviews, p_seconds: delta.seconds }))
}

export const progressQueue = createSaveQueue(writeProgress, kv('belajar:pending-progress'))
export const logQueue = createLogQueue(logDay, kv('belajar:pending-log'))

/** Writes everything still queued; false if anything is left. */
export async function flushAll(): Promise<boolean> {
  const a = await progressQueue.flush()
  const b = await logQueue.flush()
  return a && b
}

export async function loadDays(): Promise<DayLog[]> {
  return check(await supabase.from('daily_log').select('day, new_count, review_count, seconds').order('day')) ?? []
}
