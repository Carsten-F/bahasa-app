<script lang="ts">
  import Icon from '../ui/Icon.svelte'
  import { speak } from '../voice'
  let { text, slow = false, size = 'md', label = 'Anhören' }: { text: string; slow?: boolean; size?: 'md' | 'lg'; label?: string } = $props()
  let playing = $state(false)
  async function play() {
    playing = true
    await speak(text, { slow })
    playing = false
  }
</script>

<button class="spk {size}" class:playing onclick={play} aria-label={label}>
  <Icon name={slow ? 'turtle' : 'speaker'} size={size === 'lg' ? 34 : 20} />
</button>

<style>
  .spk {
    display: inline-grid; place-items: center; border: 0; border-radius: 50%; flex: none;
    background: var(--accent-soft); color: var(--accent);
    transition: transform var(--dur-fast) var(--ease-out), background-color 200ms;
  }
  .md { width: 44px; height: 44px; }
  .lg { width: 96px; height: 96px; }
  .spk:active { transform: scale(0.92); }
  .playing { animation: pulse 1s var(--ease-out) infinite; }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 40%, transparent); } 100% { box-shadow: 0 0 0 18px transparent; } }
</style>
