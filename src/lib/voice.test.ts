import { describe, expect, it } from 'vitest'
import { loadVoices, pickVoice } from './voice'

const v = (lang: string, name = lang, localService = true) => ({ lang, name, localService }) as SpeechSynthesisVoice

describe('pickVoice', () => {
  it('recognises Android-style ms_MY as Malay', () => {
    expect(pickVoice([v('ms_MY')]).quality).toBe('ms')
  })
  it('prefers ms-MY over Indonesian', () => {
    const r = pickVoice([v('id-ID'), v('ms-MY', 'Amira')])
    expect(r.voice?.name).toBe('Amira')
    expect(r.quality).toBe('ms')
  })
  it('falls back to any ms voice before Indonesian', () => {
    expect(pickVoice([v('id-ID'), v('ms')]).voice?.lang).toBe('ms')
  })
  it('falls back to Indonesian', () => {
    expect(pickVoice([v('en-US'), v('id-ID')]).quality).toBe('id')
  })
  it('reports none when no usable voice exists', () => {
    expect(pickVoice([v('en-US')])).toEqual({ voice: null, quality: 'none' })
  })
  it('prefers a local voice on a tie', () => {
    expect(pickVoice([v('ms-MY', 'online', false), v('ms-MY', 'local', true)]).voice?.name).toBe('local')
  })
})

describe('loadVoices', () => {
  function fakeSynth(initial: SpeechSynthesisVoice[]) {
    let voices = initial
    const listeners: (() => void)[] = []
    return {
      synth: {
        getVoices: () => voices,
        addEventListener: (_: string, fn: () => void) => listeners.push(fn),
        removeEventListener: () => {},
      } as unknown as SpeechSynthesis,
      fire(next: SpeechSynthesisVoice[]) { voices = next; listeners.forEach(f => f()) },
    }
  }

  it('returns voices immediately when already loaded', async () => {
    expect(await loadVoices(fakeSynth([v('ms-MY')]).synth)).toHaveLength(1)
  })
  it('waits for voiceschanged when the list starts empty', async () => {
    const f = fakeSynth([])
    const p = loadVoices(f.synth, 1000)
    f.fire([v('ms-MY'), v('en-US')])
    expect(await p).toHaveLength(2)
  })
  it('gives up with an empty list after the timeout', async () => {
    expect(await loadVoices(fakeSynth([]).synth, 20)).toEqual([])
  })
})
