<script lang="ts">
  let { value, size = 168, stroke = 16, children }: { value: number; size?: number; stroke?: number; children?: import('svelte').Snippet } = $props()
  const r = $derived((size - stroke) / 2)
  const c = $derived(2 * Math.PI * r)
  const clamped = $derived(Math.max(0, Math.min(1, value)))
</script>

<div class="ring" style:width="{size}px" style:height="{size}px" role="img" aria-label="{Math.round(clamped * 100)} Prozent vom Tagesziel">
  <svg width={size} height={size} viewBox="0 0 {size} {size}">
    <circle cx={size / 2} cy={size / 2} {r} stroke-width={stroke} class="track" />
    <circle cx={size / 2} cy={size / 2} {r} stroke-width={stroke} class="bar"
      stroke-dasharray={c} stroke-dashoffset={c * (1 - clamped)} />
  </svg>
  <div class="center">{@render children?.()}</div>
</div>

<style>
  .ring { position: relative; display: grid; place-items: center; }
  svg { position: absolute; inset: 0; transform: rotate(-90deg); }
  circle { fill: none; }
  .track { stroke: var(--fill); }
  .bar { stroke: var(--accent); stroke-linecap: round; transition: stroke-dashoffset 900ms var(--ease-spring); }
  .center { position: relative; text-align: center; }
</style>
