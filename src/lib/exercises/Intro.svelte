<script lang="ts">
  import type { Card } from '../content/types'
  import { speak } from '../voice'
  import SpeakButton from './SpeakButton.svelte'
  let { card, slow }: { card: Card; slow: boolean } = $props()
  $effect(() => { speak(card.ms, { slow }) })
</script>

<div class="intro">
  <p class="caption tag">Neues Wort</p>
  <div class="emoji" aria-hidden="true">{card.emoji}</div>
  <h2 class="word ms">{card.ms}</h2>
  <p class="de">{card.de}</p>
  <div class="actions">
    <SpeakButton text={card.ms} {slow} />
    <SpeakButton text={card.ms} slow label="Langsam anhören" />
  </div>
  {#if card.hinweis}<p class="hint footnote">💡 {card.hinweis}</p>{/if}
  <div class="example group">
    <div class="row">
      <span class="grow"><span class="ms headline block">{card.beispiel_ms}</span><span class="footnote">{card.beispiel_de}</span></span>
      <SpeakButton text={card.beispiel_ms} {slow} label="Beispielsatz anhören" />
    </div>
  </div>
</div>

<style>
  .intro { display: grid; justify-items: center; text-align: center; gap: 6px; width: 100%; }
  .tag { text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; color: var(--accent); }
  .emoji { font-size: 5.5rem; line-height: 1.1; margin: 8px 0; animation: float-in 600ms var(--ease-spring) both; }
  .word { font-size: 2.5rem; line-height: 1.1; font-weight: 700; letter-spacing: -0.03em; }
  .de { margin: 0; color: var(--label-2); font-size: 1.1875rem; }
  .actions { display: flex; gap: 12px; margin: 14px 0 6px; }
  .hint { max-width: 420px; }
  .example { width: 100%; margin-top: 10px; text-align: left; }
  .block { display: block; }
  @keyframes float-in { from { opacity: 0; transform: scale(0.6) translateY(12px); } }
</style>
