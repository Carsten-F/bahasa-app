<script lang="ts">
  export type Option = { key: string; label: string; emoji?: string; ms?: boolean }
  let { options, correct, onPick }: { options: Option[]; correct: string; onPick: (ok: boolean) => void } = $props()
  let picked = $state<string | null>(null)

  function pick(key: string) {
    if (picked) return
    picked = key
    onPick(key === correct)
  }

  function onkey(e: KeyboardEvent) {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return
    const n = Number(e.key)
    if (n >= 1 && n <= options.length) pick(options[n - 1].key)
  }
</script>

<svelte:window onkeydown={onkey} />

<div class="choices" class:grid={options.every(o => o.emoji)}>
  {#each options as o, i (o.key)}
    <button class="choice" onclick={() => pick(o.key)} disabled={picked !== null}
      class:right={picked && o.key === correct} class:wrong={picked === o.key && o.key !== correct}>
      {#if o.emoji}<span class="emoji" aria-hidden="true">{o.emoji}</span>{/if}
      <span class="label" class:ms={o.ms}>{o.label}</span>
      <kbd aria-hidden="true">{i + 1}</kbd>
    </button>
  {/each}
</div>

<style>
  .choices { display: grid; gap: 10px; width: 100%; }
  .choices.grid { grid-template-columns: 1fr 1fr; }
  .choice {
    position: relative; display: flex; align-items: center; gap: 12px;
    min-height: 60px; padding: 12px 16px; border-radius: var(--r-lg); border: 0;
    background: var(--surface); box-shadow: var(--shadow-card), inset 0 0 0 1px var(--separator);
    text-align: left; font-size: 1.0625rem; font-weight: 500;
    transition: transform var(--dur-fast) var(--ease-out), background-color 200ms, box-shadow 200ms, opacity 200ms;
  }
  .grid .choice { flex-direction: column; justify-content: center; gap: 6px; min-height: 128px; text-align: center; }
  .choice:active { transform: scale(0.97); }
  .choice:disabled { cursor: default; }
  .choice:disabled:not(.right):not(.wrong) { opacity: 0.45; }
  .emoji { font-size: 2.6rem; line-height: 1; }
  .label { flex: 1; }
  .label.ms { font-family: var(--font-display); font-weight: 600; }
  .grid .label { flex: none; font-size: 0.9375rem; }
  kbd { position: absolute; top: 8px; right: 10px; font: 600 0.6875rem var(--font); color: var(--label-3); }
  @media (hover: none) { kbd { display: none; } }
  .right { background: var(--success-soft); box-shadow: inset 0 0 0 2px var(--success); color: var(--success); animation: pop 400ms var(--ease-spring); }
  .wrong { background: var(--danger-soft); box-shadow: inset 0 0 0 2px var(--danger); color: var(--danger); animation: shake 380ms var(--ease-out); }
  @keyframes pop { 40% { transform: scale(1.03); } }
  @keyframes shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
</style>
