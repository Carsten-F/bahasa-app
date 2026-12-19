export type VoiceQuality = 'ms' | 'id' | 'none'
export type VoicePick = { voice: SpeechSynthesisVoice | null; quality: VoiceQuality }

type VoiceLike = Pick<SpeechSynthesisVoice, 'lang' | 'name' | 'localService'>

const langOf = (v: VoiceLike) => v.lang.replace('_', '-').toLowerCase()

export function pickVoice(voices: VoiceLike[]): VoicePick {
  const tiers: [VoiceQuality, (l: string) => boolean][] = [
    ['ms', l => l === 'ms-my'],
    ['ms', l => l === 'ms' || l.startsWith('ms-')],
    ['id', l => l === 'id' || l.startsWith('id-')],
  ]
  for (const [quality, test] of tiers) {
    const hits = voices.filter(v => test(langOf(v)))
    if (hits.length) {
      const voice = hits.find(v => v.localService) ?? hits[0]
      return { voice: voice as SpeechSynthesisVoice, quality }
    }
  }
  return { voice: null, quality: 'none' }
}

/** getVoices() is empty on first call in Chrome and Safari; wait for voiceschanged or a timeout. */
export function loadVoices(synth: SpeechSynthesis = speechSynthesis, timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  const now = synth.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(timer)
      synth.removeEventListener('voiceschanged', done)
      resolve(synth.getVoices())
    }
    const timer = setTimeout(done, timeoutMs)
    synth.addEventListener('voiceschanged', done)
  })
}

let picked: Promise<VoicePick> | null = null

export function currentVoice(): Promise<VoicePick> {
  if (typeof speechSynthesis === 'undefined') return Promise.resolve({ voice: null, quality: 'none' })
  picked ??= loadVoices().then(pickVoice)
  return picked
}

// Chrome can garbage-collect a playing utterance and then never fire onend; holding it prevents that.
let current: SpeechSynthesisUtterance | null = null

export async function speak(text: string, opts: { slow?: boolean } = {}): Promise<void> {
  const { voice } = await currentVoice()
  if (typeof speechSynthesis === 'undefined') return
  speechSynthesis.cancel()
  const u = (current = new SpeechSynthesisUtterance(text))
  u.lang = voice?.lang.replace('_', '-') ?? 'ms-MY'
  if (voice) u.voice = voice
  u.rate = opts.slow ? 0.6 : 0.9
  return new Promise(resolve => {
    u.onend = () => resolve()
    u.onerror = () => resolve()
    speechSynthesis.speak(u)
  })
}

/** iOS only lets speech start from a user gesture; call this synchronously inside a tap handler. */
export function unlockSpeech(): void {
  if (typeof speechSynthesis === 'undefined') return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  speechSynthesis.speak(u)
}
