<script lang="ts">
  import type { Card } from '../content/types'
  import { grade } from '../match'
  import type { Grade } from '../srs'
  import { speak } from '../voice'
  import SpeakButton from './SpeakButton.svelte'

  let { card, slow, onAnswer }: { card: Card; slow: boolean; onAnswer: (g: Grade) => void } = $props()
  let value = $state('')
  let result = $state<Grade | null>(null)
  let input: HTMLInputElement

  $effect(() => { speak(card.ms, { slow }); input?.focus({ preventScroll: true }) })

  function check(e: SubmitEvent) {
    e.preventDefault()
    if (result || !value.trim()) return
    result = grade(value, [card.ms, ...(card.alt ?? [])])
    onAnswer(result)
  }
</script>

<form class="ex" onsubmit={check}>
  <p class="prompt">Schreib, was du hörst</p>
  <div class="listen">
    <SpeakButton text={card.ms} {slow} size="lg" />
    <SpeakButton text={card.ms} slow label="Langsam anhören" />
  </div>
  <p class="footnote">{card.emoji} {card.de}</p>
  <input bind:this={input} class="field answer ms {result ?? ''}" bind:value readonly={result !== null}
    autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" lang="ms" placeholder="Auf Malaiisch tippen …" />
  {#if !result}<button class="btn btn-primary btn-block" disabled={!value.trim()}>Prüfen</button>{/if}
</form>

<style>
  .ex { display: grid; justify-items: center; gap: 16px; width: 100%; }
  .prompt { margin: 0; font: 700 1.375rem/1.2 var(--font-display); letter-spacing: -0.02em; }
  .listen { display: flex; align-items: center; gap: 14px; }
  .answer { text-align: center; font-size: 1.375rem; min-height: 60px; font-weight: 600; }
  .answer.correct { box-shadow: inset 0 0 0 2px var(--success); color: var(--success); }
  .answer.almost { box-shadow: inset 0 0 0 2px var(--warning); color: var(--warning); }
  .answer.wrong { box-shadow: inset 0 0 0 2px var(--danger); color: var(--danger); }
</style>
