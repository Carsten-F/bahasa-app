<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Card } from '../content/types'
  import { grade } from '../match'
  import { currentSpeakMode, listen, startRecording, type Listening, type Recording } from '../recognize'
  import type { Grade } from '../srs'
  import Icon from '../ui/Icon.svelte'
  import SpeakButton from './SpeakButton.svelte'

  let { card, slow, onAnswer: report }: { card: Card; slow: boolean; onAnswer: (g: Grade | null) => void } = $props()
  let answered = $state(false)
  let gone = false
  const onAnswer = (g: Grade | null) => { if (!answered && !gone) { answered = true; report(g) } }
  // Android Chrome cannot give the mic to recording and recognition at once.
  const android = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)
  let starting = false

  let mode = $state(currentSpeakMode())
  let phase = $state<'idle' | 'recording' | 'done'>('idle')
  let heard = $state<string[]>([])
  let result = $state<Grade | null>(null)
  let clipUrl = $state<string | null>(null)
  let rec: Recording | null = null
  let lis: Listening | null = null

  async function start() {
    if (starting) return
    if (phase === 'recording') return stop()
    starting = true
    phase = 'recording'
    rec = mode === 'recognize' && android ? null : await startRecording(7000)
    if (mode === 'recognize' && !gone) lis = listen('ms-MY', 7000)
    starting = false
    if (gone) { rec?.stop(); lis?.stop(); return }
    if (!rec && !lis) { mode = currentSpeakMode(); phase = 'idle'; return }
    lis?.result.then(() => { if (phase === 'recording') stop() })
  }

  async function stop() {
    lis?.stop()
    const [blob, alts] = await Promise.all([rec?.stop() ?? null, lis?.result ?? Promise.resolve<string[]>([])])
    if (clipUrl) URL.revokeObjectURL(clipUrl)
    clipUrl = blob ? URL.createObjectURL(blob) : null
    heard = alts
    phase = 'done'
    rec = null
    lis = null
    if (gone) return
    // Recognition turned out unusable here: switch to recording only and let the user try again.
    if (mode === 'recognize' && !alts.length && currentSpeakMode() !== 'recognize') {
      mode = currentSpeakMode()
      phase = 'idle'
      return
    }
    mode = currentSpeakMode() === 'skip' && !blob ? 'skip' : mode
    if (mode === 'recognize') {
      const grades = alts.map(a => grade(a, [card.ms, ...(card.alt ?? [])]))
      result = grades.includes('correct') ? 'correct' : grades.includes('almost') ? 'almost' : 'wrong'
      // An empty result usually means the recogniser heard nothing: let the user try again instead of failing them.
      if (alts.length) onAnswer(result)
      else { result = null; phase = clipUrl ? 'done' : 'idle' }
    } else {
      onAnswer(null)
    }
  }

  onDestroy(() => {
    gone = true
    lis?.stop()
    rec?.stop()
    if (clipUrl) URL.revokeObjectURL(clipUrl)
  })
</script>

<div class="ex">
  <p class="prompt">Sprich nach</p>
  <div class="target">
    <span class="emoji" aria-hidden="true">{card.emoji}</span>
    <span class="word ms">{card.ms}</span>
    <span class="footnote">{card.de}</span>
  </div>

  {#if mode === 'skip'}
    <p class="footnote center">Kein Mikrofon verfügbar. Sprich den Satz einfach laut nach.</p>
    <div class="pair"><SpeakButton text={card.ms} {slow} label="Vorlage" /></div>
    <button class="btn btn-secondary" onclick={() => onAnswer(null)}>Habe ich gesagt</button>
  {:else}
    <div class="pair">
      <div class="lab"><SpeakButton text={card.ms} {slow} label="Vorlage anhören" /><span class="caption">Vorlage</span></div>
      <button class="mic" class:rec={phase === 'recording'} onclick={start} disabled={result !== null}
        aria-label={phase === 'recording' ? 'Aufnahme beenden' : 'Aufnahme starten'}>
        <Icon name={phase === 'recording' ? 'stop' : 'mic'} size={36} />
      </button>
      <div class="lab">
        <button class="icon-btn mine" disabled={!clipUrl} onclick={() => clipUrl && new Audio(clipUrl).play()} aria-label="Meine Aufnahme anhören">
          <Icon name="play" size={18} />
        </button>
        <span class="caption">Ich</span>
      </div>
    </div>

    <p class="status footnote" aria-live="polite">
      {#if phase === 'recording'}Ich höre zu … tippe zum Beenden.
      {:else if phase === 'done' && mode === 'recognize' && heard.length}Verstanden: „{heard[0]}“
      {:else if phase === 'done' && mode === 'recognize'}Ich habe nichts verstanden. Versuch es noch einmal, etwas lauter.
      {:else if phase === 'done'}Hör dir beide Versionen an und vergleiche.
      {:else}Tippe auf das Mikrofon und sprich.{/if}
    </p>
    {#if !answered && phase !== 'recording'}
      <button class="btn btn-plain" onclick={() => onAnswer(null)}>Gerade nicht sprechen</button>
    {/if}
  {/if}
</div>

<style>
  .ex { display: grid; justify-items: center; gap: 18px; width: 100%; }
  .prompt { margin: 0; font: 700 1.375rem/1.2 var(--font-display); letter-spacing: -0.02em; }
  .target { display: grid; justify-items: center; gap: 2px; text-align: center; }
  .emoji { font-size: 3.5rem; line-height: 1.1; }
  .word { font-size: 2rem; font-weight: 700; letter-spacing: -0.025em; line-height: 1.15; }
  .pair { display: flex; align-items: center; gap: 28px; margin-top: 6px; }
  .lab { display: grid; justify-items: center; gap: 4px; }
  .mine { color: var(--accent); }
  .mic {
    width: 92px; height: 92px; border-radius: 50%; border: 0; display: grid; place-items: center;
    background: var(--accent); color: var(--on-accent); box-shadow: 0 8px 24px color-mix(in srgb, var(--accent) 35%, transparent);
    transition: transform var(--dur-fast) var(--ease-out), background-color 200ms;
  }
  .mic:active { transform: scale(0.94); }
  .mic:disabled { opacity: 0.5; }
  .mic.rec { background: var(--danger); animation: breathe 1.4s ease-in-out infinite; }
  @keyframes breathe { 50% { transform: scale(1.06); } }
  .status { min-height: 2.6em; text-align: center; margin: 0; }
  .center { text-align: center; }
</style>
