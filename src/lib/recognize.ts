export type SpeakMode = 'recognize' | 'record-only' | 'skip'

export function speakMode(env: { hasRecognition: boolean; hasMediaRecorder: boolean; micDenied: boolean; recognitionBroken: boolean }): SpeakMode {
  if (env.micDenied) return 'skip'
  if (env.hasRecognition && !env.recognitionBroken) return 'recognize'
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
// Recognition exists but cannot run here (Safari homescreen, Android mic busy, offline): record instead.
let recognitionBroken = false

export function currentSpeakMode(): SpeakMode {
  return speakMode({
    hasRecognition: Boolean(RecognitionImpl()),
    hasMediaRecorder: typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia),
    micDenied,
    recognitionBroken,
  })
}

export type Listening = { stop(): void; result: Promise<string[]> }

/** Listen once; resolves with the recognised alternatives (empty when nothing was understood). */
export function listen(lang = 'ms-MY', timeoutMs = 6000, Ctor = RecognitionImpl()): Listening {
  if (!Ctor) return { stop() {}, result: Promise.resolve([]) }
  const rec = new Ctor()
  rec.lang = lang
  rec.interimResults = false
  rec.maxAlternatives = 3
  rec.continuous = false
  const result = new Promise<string[]>(resolve => {
    let alts: string[] = []
    rec.onresult = e => { alts = Array.from(e.results[0] ?? [], a => a.transcript) }
    const finish = () => { clearTimeout(timer); clearTimeout(hard); resolve(alts) }
    rec.onerror = e => {
      if (e.error === 'not-allowed') micDenied = true
      if (['service-not-allowed', 'audio-capture', 'network', 'language-not-supported'].includes(e.error)) recognitionBroken = true
      finish()
    }
    rec.onend = finish
    const timer = setTimeout(() => rec.stop(), timeoutMs)
    // Some browsers never fire onend after stop(); never let the lesson hang on that.
    const hard = setTimeout(finish, timeoutMs + 1500)
    try { rec.start() } catch { finish() }
  })
  return {
    stop: () => {
      try { rec.stop() } catch { /* already stopped */ }
      setTimeout(() => rec.onend?.(), 1500)
    },
    result,
  }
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
  let rec: MediaRecorder
  try {
    rec = new MediaRecorder(stream)
  } catch {
    stream.getTracks().forEach(t => t.stop())
    return null
  }
  const chunks: Blob[] = []
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
  const done = new Promise<Blob | null>(resolve => {
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop())
      resolve(chunks.length ? new Blob(chunks, { type: rec.mimeType }) : null)
    }
  })
  try {
    rec.start()
  } catch {
    stream.getTracks().forEach(t => t.stop())
    return null
  }
  const timer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), maxMs)
  return {
    stop() {
      clearTimeout(timer)
      if (rec.state !== 'inactive') rec.stop()
      return done
    },
  }
}
