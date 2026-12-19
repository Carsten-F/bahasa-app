export type SpeakMode = 'recognize' | 'record-only' | 'skip'

export function speakMode(env: { hasRecognition: boolean; hasMediaRecorder: boolean; micDenied: boolean }): SpeakMode {
  if (env.micDenied) return 'skip'
  if (env.hasRecognition) return 'recognize'
  return env.hasMediaRecorder ? 'record-only' : 'skip'
}

type Recognition = {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void; stop(): void; abort(): void
}
type RecognitionCtor = new () => Recognition

const RecognitionImpl = (): RecognitionCtor | undefined =>
  typeof window === 'undefined' ? undefined
    : (window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: RecognitionCtor }).webkitSpeechRecognition

let micDenied = false

export function currentSpeakMode(): SpeakMode {
  return speakMode({
    hasRecognition: Boolean(RecognitionImpl()),
    hasMediaRecorder: typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia),
    micDenied,
  })
}

export type Listening = { stop(): void; result: Promise<string[]> }

/** Listen once; resolves with the recognised alternatives (empty when nothing was understood). */
export function listen(lang = 'ms-MY', timeoutMs = 6000): Listening {
  const Ctor = RecognitionImpl()
  if (!Ctor) return { stop() {}, result: Promise.resolve([]) }
  const rec = new Ctor()
  rec.lang = lang
  rec.interimResults = false
  rec.maxAlternatives = 3
  rec.continuous = false
  const result = new Promise<string[]>(resolve => {
    let alts: string[] = []
    rec.onresult = e => { alts = Array.from(e.results[0] ?? [], a => a.transcript) }
    rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') micDenied = true }
    rec.onend = () => { clearTimeout(timer); resolve(alts) }
    const timer = setTimeout(() => rec.stop(), timeoutMs)
    try { rec.start() } catch { resolve([]) }
  })
  return { stop: () => rec.stop(), result }
}

export type Recording = { stop(): Promise<Blob | null> }

/** Start recording the microphone; returns null when the mic is unavailable or denied. */
export async function startRecording(maxMs = 6000): Promise<Recording | null> {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) return null
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (e) {
    if (e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) micDenied = true
    return null
  }
  const rec = new MediaRecorder(stream)
  const chunks: Blob[] = []
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
  const done = new Promise<Blob | null>(resolve => {
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop())
      resolve(chunks.length ? new Blob(chunks, { type: rec.mimeType }) : null)
    }
  })
  rec.start()
  const timer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), maxMs)
  return {
    stop() {
      clearTimeout(timer)
      if (rec.state !== 'inactive') rec.stop()
      return done
    },
  }
}
