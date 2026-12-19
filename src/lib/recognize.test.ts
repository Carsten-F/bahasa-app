import { afterEach, describe, expect, it, vi } from 'vitest'
import { listen, speakMode } from './recognize'

const env = { hasRecognition: true, hasMediaRecorder: true, micDenied: false, recognitionBroken: false }

describe('speakMode', () => {
  it('uses recognition when available and the mic is allowed', () => {
    expect(speakMode(env)).toBe('recognize')
  })
  it('falls back to recording only without speech recognition', () => {
    expect(speakMode({ ...env, hasRecognition: false })).toBe('record-only')
  })
  it('falls back to recording only when recognition failed with a service error', () => {
    expect(speakMode({ ...env, recognitionBroken: true })).toBe('record-only')
  })
  it('skips when the microphone is denied', () => {
    expect(speakMode({ ...env, micDenied: true })).toBe('skip')
  })
  it('skips when neither recognition nor recording exists', () => {
    expect(speakMode({ ...env, hasRecognition: false, hasMediaRecorder: false })).toBe('skip')
  })
})

/** A recogniser that never fires onend, like some iOS builds after stop() or an error. */
class SilentRecognition {
  lang = ''; interimResults = false; maxAlternatives = 1; continuous = false
  onresult = null; onerror: ((e: { error: string }) => void) | null = null; onend = null
  static last: SilentRecognition
  constructor() { SilentRecognition.last = this }
  start() {} stop() {} abort() {}
}

describe('listen', () => {
  afterEach(() => vi.useRealTimers())
  it('resolves even when the recogniser never ends', async () => {
    vi.useFakeTimers()
    const l = listen('ms-MY', 1000, SilentRecognition)
    l.stop()
    vi.advanceTimersByTime(3000)
    await expect(l.result).resolves.toEqual([])
  })
  it('resolves on an error without waiting for onend', async () => {
    const l = listen('ms-MY', 60_000, SilentRecognition)
    SilentRecognition.last.onerror?.({ error: 'no-speech' })
    await expect(l.result).resolves.toEqual([])
  })
})
