import { supabase } from './supabase'
import { createSaveQueue, type ProgressRow } from './queue'
import type { IntroFacts } from './intro'
import type { Progress } from './session'

export { createSaveQueue, streak, type ProgressRow } from './queue'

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

export const progressQueue = createSaveQueue(writeProgress)

export async function logDay(day: string, delta: { new: number; reviews: number; seconds: number }): Promise<void> {
  check(await supabase.rpc('log_day', { p_day: day, p_new: delta.new, p_reviews: delta.reviews, p_seconds: delta.seconds }))
}

export async function loadDays(): Promise<DayLog[]> {
  return check(await supabase.from('daily_log').select('day, new_count, review_count, seconds').order('day')) ?? []
}
