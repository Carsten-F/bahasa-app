<script lang="ts">
  import { onMount } from 'svelte'
  import type { Unit, Choice } from '../content/types'
  import { speak } from '../voice'
  import { shuffle } from './pick'
  import SpeakButton from './SpeakButton.svelte'

  let { unit, slow, onDone }: { unit: Unit; slow: boolean; onDone: () => void } = $props()
  const lines = unit.roleplay.lines
  let shown = $state(0)          // lines revealed so far
  let wrong = $state<Choice | null>(null)
  let choices = $state<Choice[]>([])
  let log: HTMLDivElement
  let gone = false

  async function advance() {
    while (shown < lines.length && !gone) {
      const l = lines[shown]
      if (l.speaker === 'user' && l.choices) {
        choices = shuffle(l.choices)
        wrong = null
        return
      }
      shown++
      queueMicrotask(() => log?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' }))
      await speak(l.ms, { slow })
    }
    if (shown >= lines.length && !gone) onDone()
  }

  function pick(c: Choice) {
    if (!c.correct) { wrong = c; return }
    choices = []
    shown++
    speak(c.ms, { slow }).then(advance)
  }

  // onMount, not $effect: advance() reads and writes `shown`, which would re-run an effect and start parallel loops.
  onMount(() => { advance(); return () => { gone = true } })
</script>

<div class="rp">
  <p class="caption tag">Rollenspiel</p>
  <h2 class="title">{unit.roleplay.title}</h2>

  <div class="log" bind:this={log}>
    {#each lines.slice(0, shown) as l, i (i)}
      <div class="bubble {l.speaker}">
        <span class="ms">{l.ms}</span>
        <span class="tr">{l.de}</span>
      </div>
    {/each}
  </div>

  {#if choices.length}
    <p class="footnote">Was antwortest du? Wähle und sprich es laut nach.</p>
    <div class="answers">
      {#each choices as c}
        <button class="answer" class:bad={wrong === c} onclick={() => pick(c)}>
          <span class="ms">{c.ms}</span><span class="footnote">{c.de}</span>
        </button>
      {/each}
    </div>
    {#if wrong}<p class="hint footnote" role="status">Nicht ganz – „{wrong.ms}“ heißt „{wrong.de}“. Probier die andere Antwort.</p>{/if}
    <SpeakButton text={lines[shown].ms} {slow} label="Richtige Antwort anhören" />
  {/if}
</div>

<style>
  .rp { display: grid; gap: 12px; width: 100%; }
  .tag { text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; color: var(--accent); text-align: center; }
  .title { text-align: center; margin-bottom: 8px; }
  .log { display: flex; flex-direction: column; gap: 8px; }
  .bubble {
    max-width: 82%; padding: 9px 14px; border-radius: 20px; display: grid; gap: 1px;
    animation: bubble-in 420ms var(--ease-spring) both; transform-origin: bottom left;
  }
  .bubble .ms { font-size: 1.0625rem; font-weight: 500; }
  .bubble .tr { font-size: 0.8125rem; opacity: 0.72; }
  .bubble.app { align-self: flex-start; background: var(--surface); box-shadow: var(--shadow-card); border-bottom-left-radius: 6px; }
  .bubble.user { align-self: flex-end; background: var(--accent); color: var(--on-accent); border-bottom-right-radius: 6px; transform-origin: bottom right; }
  @keyframes bubble-in { from { opacity: 0; transform: scale(0.85) translateY(8px); } }
  .answers { display: grid; gap: 8px; }
  .answer {
    display: grid; gap: 2px; text-align: left; padding: 12px 16px; border: 0; border-radius: var(--r-lg);
    background: var(--surface); box-shadow: var(--shadow-card), inset 0 0 0 1px var(--separator);
    transition: transform var(--dur-fast) var(--ease-out);
  }
  .answer .ms { font-weight: 600; font-size: 1.0625rem; }
  .answer:active { transform: scale(0.98); }
  .answer.bad { box-shadow: inset 0 0 0 2px var(--danger); animation: shake 380ms var(--ease-out); }
  .hint { color: var(--danger); margin: 0; }
  @keyframes shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
</style>
