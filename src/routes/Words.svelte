<script lang="ts">
  import { units } from '../lib/content/index'
  import { app, extraCards, today } from '../lib/state.svelte'
  import { speak } from '../lib/voice'
  import Icon from '../lib/ui/Icon.svelte'

  let open = $state<string | null>(units[0]?.id ?? null)
  const intro = $derived(extraCards())
  const sections = $derived([
    ...(intro.length ? [{ id: 'intro', title: 'Meine Vorstellung', cards: intro }] : []),
    ...units.map(u => ({ id: u.id, title: `${u.order}. ${u.title}`, cards: u.cards })),
  ])

  function status(id: string): { label: string; tone: string } {
    const s = app.progress[id]
    if (!s) return { label: 'neu', tone: 'new' }
    if (s.due_on <= today()) return { label: 'fällig', tone: 'due' }
    if (s.interval_days >= 21) return { label: 'sitzt', tone: 'solid' }
    return { label: 'lernt', tone: 'learning' }
  }
</script>

<div class="page fade-in">
  <h1 class="large-title">Wörter</h1>

  {#each sections as sec (sec.id)}
    {@const learned = sec.cards.filter(c => app.progress[c.id]).length}
    <button class="group-header head" aria-expanded={open === sec.id} onclick={() => (open = open === sec.id ? null : sec.id)}>
      <span>{sec.title}</span>
      <span class="count">{learned}/{sec.cards.length}</span>
      <span class="chev" class:rot={open === sec.id}><Icon name="chevron" size={16} /></span>
    </button>
    {#if open === sec.id}
      <div class="group fade-in">
        {#each sec.cards as c (c.id)}
          {@const st = status(c.id)}
          <button class="row" onclick={() => speak(c.ms, { slow: app.profile.settings.slowSpeech })} aria-label="{c.ms} anhören">
            <span class="emoji" aria-hidden="true">{c.emoji}</span>
            <span class="grow">
              <span class="ms headline">{c.ms}</span>
              <span class="footnote de">{c.de}</span>
            </span>
            <span class="pill {st.tone}">{st.label}</span>
            <span class="spk"><Icon name="speaker" size={18} /></span>
          </button>
        {/each}
      </div>
    {/if}
  {/each}
</div>

<style>
  .head {
    display: flex; align-items: center; gap: 8px; width: calc(100% - 32px);
    border: 0; background: none; padding: 0; text-align: left; font: inherit;
    font-size: 0.8125rem; text-transform: uppercase; letter-spacing: 0.02em; color: var(--label-2);
  }
  .head span:first-child { flex: 1; }
  .count { font-variant-numeric: tabular-nums; }
  .chev { display: inline-grid; transition: transform 250ms var(--ease-spring); }
  .chev.rot { transform: rotate(90deg); }
  .emoji { font-size: 1.6rem; width: 36px; text-align: center; }
  .grow { display: grid; }
  .de { margin-top: 1px; }
  .spk { color: var(--accent); }
  .pill { font-size: 0.6875rem; font-weight: 600; padding: 3px 8px; border-radius: 999px; letter-spacing: 0.02em; }
  .pill.new { background: var(--fill); color: var(--label-2); }
  .pill.due { background: var(--warning-soft); color: var(--warning); }
  .pill.learning { background: var(--accent-soft); color: var(--accent); }
  .pill.solid { background: var(--success-soft); color: var(--success); }
  .row:active { background: var(--fill); }
</style>
