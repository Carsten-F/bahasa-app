<script lang="ts" module>
  export type Tab = 'today' | 'words' | 'profile'
</script>

<script lang="ts">
  import Icon from './Icon.svelte'
  let { tab = $bindable() }: { tab: Tab } = $props()
  const items: { id: Tab; label: string }[] = [
    { id: 'today', label: 'Heute' },
    { id: 'words', label: 'Wörter' },
    { id: 'profile', label: 'Profil' },
  ]
</script>

<nav class="tabbar" aria-label="Hauptnavigation">
  {#each items as it}
    <button class="tab" class:active={tab === it.id} aria-current={tab === it.id ? 'page' : undefined} onclick={() => (tab = it.id)}>
      <Icon name={it.id} size={24} />
      <span>{it.label}</span>
    </button>
  {/each}
</nav>

<style>
  .tabbar {
    position: fixed; inset: auto 0 0 0; z-index: 10;
    display: flex; justify-content: center;
    padding-bottom: env(safe-area-inset-bottom);
    background: var(--material);
    backdrop-filter: blur(24px) saturate(180%);
    -webkit-backdrop-filter: blur(24px) saturate(180%);
    border-top: 0.5px solid var(--separator);
  }
  .tab {
    flex: 1; max-width: 160px; height: var(--tabbar-h);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    border: 0; background: none; color: var(--label-2);
    font-size: 0.625rem; font-weight: 500; letter-spacing: 0.01em;
    transition: color 150ms, transform var(--dur-fast) var(--ease-out);
  }
  .tab:active { transform: scale(0.94); }
  .tab.active { color: var(--accent); }
</style>
