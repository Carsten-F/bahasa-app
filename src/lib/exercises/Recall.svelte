<script lang="ts">
  import type { Card } from '../content/types'
  import type { Grade } from '../srs'
  import { speak } from '../voice'
  import Choices from './Choices.svelte'
  import { choicesFor } from './pick'

  let { card, pool, slow, onAnswer }: { card: Card; pool: Card[]; slow: boolean; onAnswer: (g: Grade) => void } = $props()
  const options = choicesFor(card, pool).map(c => ({ key: c.id, label: c.ms, ms: true }))
</script>

<div class="ex">
  <p class="prompt">Wie sagt man das auf Malaiisch?</p>
  <div class="cue"><span class="emoji" aria-hidden="true">{card.emoji}</span><span class="de">{card.de}</span></div>
  <Choices {options} correct={card.id} onPick={ok => { onAnswer(ok ? 'correct' : 'wrong'); speak(card.ms, { slow }) }} />
</div>

<style>
  .ex { display: grid; justify-items: center; gap: 22px; width: 100%; }
  .prompt { margin: 0; font: 700 1.375rem/1.2 var(--font-display); letter-spacing: -0.02em; text-align: center; }
  .cue { display: grid; justify-items: center; gap: 4px; }
  .emoji { font-size: 4rem; line-height: 1.1; }
  .de { font-size: 1.375rem; font-weight: 600; }
</style>
