<script lang="ts">
  import type { Card } from '../content/types'
  import type { Grade } from '../srs'
  import { speak } from '../voice'
  import Choices from './Choices.svelte'
  import SpeakButton from './SpeakButton.svelte'
  import { choicesFor } from './pick'

  let { card, pool, slow, onAnswer }: { card: Card; pool: Card[]; slow: boolean; onAnswer: (g: Grade) => void } = $props()
  const options = choicesFor(card, pool).map(c => ({ key: c.id, label: c.de, emoji: c.emoji }))
  $effect(() => { speak(card.ms, { slow }) })
</script>

<svelte:window onkeydown={e => { if (e.key === ' ' && (e.target as HTMLElement)?.tagName !== 'INPUT') { e.preventDefault(); speak(card.ms, { slow }) } }} />

<div class="ex">
  <p class="prompt">Was hörst du?</p>
  <SpeakButton text={card.ms} {slow} size="lg" />
  <Choices {options} correct={card.id} onPick={ok => onAnswer(ok ? 'correct' : 'wrong')} />
</div>

<style>
  .ex { display: grid; justify-items: center; gap: 24px; width: 100%; }
  .prompt { margin: 0; font: 700 1.375rem/1.2 var(--font-display); letter-spacing: -0.02em; }
</style>
