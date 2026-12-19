<script lang="ts">
  import { units } from '../lib/content/index'
  import { buildSession, currentUnit } from '../lib/session'
  import { app, extraCards, today, todayLog } from '../lib/state.svelte'
  import { streak } from '../lib/store'
  import ProgressRing from '../lib/ui/ProgressRing.svelte'
  import Icon from '../lib/ui/Icon.svelte'

  let { onStart }: { onStart: () => void } = $props()

  const log = $derived(todayLog())
  const steps = $derived(buildSession({
    units, progress: app.progress, today: today(), newPerDay: app.profile.settings.newPerDay,
    newDoneToday: log?.new_count ?? 0, extraCards: extraCards(),
  }))
  const reviews = $derived(new Set(steps.filter(s => 'cardId' in s && app.progress[s.cardId]).map(s => 'cardId' in s && s.cardId)).size)
  const fresh = $derived(steps.filter(s => s.kind === 'intro').length)
  const doneToday = $derived((log?.new_count ?? 0) + (log?.review_count ?? 0))
  const goal = $derived(doneToday + reviews + fresh)
  const ratio = $derived(goal === 0 ? 0 : doneToday / goal)
  const days = $derived(streak(app.days.map(d => d.day), today()))
  const unit = $derived(currentUnit(units, app.progress))
  const unitLearned = $derived(unit ? unit.cards.filter(c => app.progress[c.id]).length : 0)
  const greeting = (() => { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat tengah hari' : h < 19 ? 'Selamat petang' : 'Selamat malam' })()
</script>

<div class="page fade-in">
  <header class="head">
    <div>
      <p class="caption">{greeting}{app.profile.intro?.name ? `, ${app.profile.intro.name}` : ''}</p>
      <h1 class="large-title">Heute</h1>
    </div>
    <div class="streak" aria-label="{days} Tage in Folge">
      <Icon name="flame" size={20} /><span>{days}</span>
    </div>
  </header>

  <section class="hero group">
    <ProgressRing value={steps.length === 0 && doneToday > 0 ? 1 : ratio}>
      {#if steps.length === 0}
        <span class="big"><Icon name="check" size={44} /></span>
        <span class="footnote">Erledigt</span>
      {:else}
        <span class="big">{Math.round(ratio * 100)}<small>%</small></span>
        <span class="footnote">Tagesziel</span>
      {/if}
    </ProgressRing>

    <div class="counts">
      <div><strong>{reviews}</strong><span class="footnote">Wiederholungen</span></div>
      <div class="divider"></div>
      <div><strong>{fresh}</strong><span class="footnote">neue Wörter</span></div>
    </div>

    {#if steps.length > 0}
      <button class="btn btn-primary btn-block start" onclick={onStart}>Lektion starten</button>
      <p class="footnote center">etwa {Math.max(2, Math.round(steps.length * 0.25))} Minuten</p>
    {:else if !unit}
      <p class="footnote center">Stufe 1 ist durch – stark! Wiederholungen kommen, sobald sie fällig sind.</p>
    {:else}
      <p class="footnote center">Für heute ist alles geschafft. Sampai jumpa esok – bis morgen!</p>
    {/if}
  </section>

  {#if unit}
    <h2 class="group-header">Aktuelle Einheit</h2>
    <div class="group">
      <div class="row">
        <div class="grow">
          <div class="headline">{unit.order}. {unit.title}</div>
          <div class="bar" aria-hidden="true"><span style:width="{(unitLearned / unit.cards.length) * 100}%"></span></div>
        </div>
        <span class="value">{unitLearned}/{unit.cards.length}</span>
      </div>
    </div>
  {/if}

  {#if app.error}<p class="error" role="alert">Laden fehlgeschlagen: {app.error}</p>{/if}
</div>

<style>
  .head { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 18px; }
  .streak {
    display: inline-flex; align-items: center; gap: 4px; padding: 6px 12px; border-radius: 999px;
    background: var(--surface); color: var(--flame); font-weight: 700; font-variant-numeric: tabular-nums; box-shadow: var(--shadow-card);
  }
  .hero { display: grid; justify-items: center; gap: 20px; padding: 28px 20px 20px; border-radius: var(--r-xl); }
  .big { display: block; font: 700 2.75rem/1 var(--font-display); letter-spacing: -0.03em; font-variant-numeric: tabular-nums; color: var(--accent); }
  .big small { font-size: 1.4rem; margin-left: 2px; }
  .counts { display: flex; align-items: center; gap: 28px; text-align: center; }
  .counts strong { display: block; font: 700 1.625rem/1.1 var(--font-display); font-variant-numeric: tabular-nums; }
  .divider { width: 0.5px; height: 36px; background: var(--separator); }
  .start { margin-top: 4px; }
  .center { text-align: center; margin: 0; }
  .bar { height: 6px; border-radius: 3px; background: var(--fill); margin-top: 8px; overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); border-radius: inherit; transition: width 600ms var(--ease-spring); }
  .error { margin-top: 16px; padding: 12px 14px; border-radius: var(--r-md); background: var(--danger-soft); color: var(--danger); font-size: 0.9375rem; }
</style>
