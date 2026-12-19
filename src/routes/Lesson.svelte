<script lang="ts">
  import { units } from '../lib/content/index'
  import { createResults } from '../lib/lesson'
  import { buildSession, requeue, type Step } from '../lib/session'
  import type { Grade } from '../lib/srs'
  import { addTodayLog, app, distractorPool, extraCards, findCard, today, todayLog } from '../lib/state.svelte'
  import { flushAll, logQueue, progressQueue } from '../lib/store'
  import Icon from '../lib/ui/Icon.svelte'
  import Intro from '../lib/exercises/Intro.svelte'
  import ListenPick from '../lib/exercises/ListenPick.svelte'
  import Recall from '../lib/exercises/Recall.svelte'
  import Speak from '../lib/exercises/Speak.svelte'
  import Write from '../lib/exercises/Write.svelte'
  import Roleplay from '../lib/exercises/Roleplay.svelte'

  let { onClose }: { onClose: () => void } = $props()

  const day = today()
  let steps = $state<Step[]>(buildSession({
    units, progress: app.progress, today: day, newPerDay: app.profile.settings.newPerDay,
    newDoneToday: todayLog()?.new_count ?? 0, extraCards: extraCards(),
  }))
  let i = $state(0)
  let answer = $state<{ g: Grade | null } | null>(null)
  let finished = $state(false)
  let saveFailed = $state(false)
  let saving = $state(false)
  let summary = $state({ newCount: 0, reviewCount: 0, correct: 0, total: 0 })
  const results = createResults()
  const counts = new Map<string, number>()
  const started = Date.now()
  const slow = app.profile.settings.slowSpeech

  const step = $derived(steps[i])
  const card = $derived(step && 'cardId' in step ? findCard(step.cardId) : undefined)
  const pool = $derived(card ? distractorPool(card) : [])
  const unit = $derived(step?.kind === 'roleplay' ? units.find(u => u.id === step.unitId) : undefined)
  const needsContinue = $derived(step?.kind === 'intro' || answer !== null)

  function onAnswer(g: Grade | null) {
    if (answer || !step || !('cardId' in step)) return
    answer = { g }
    results.record(step.cardId, g)
    if (g) { summary.total++; if (g !== 'wrong') summary.correct++ }
    if (g === 'wrong') steps = requeue(steps, i, counts)
  }

  function next() {
    answer = null
    if (i + 1 < steps.length) i++
    else finish()
  }

  async function finish() {
    finished = true
    const r = results.finalize(app.progress, day)
    for (const [id, s] of r.updates) { app.progress[id] = s; progressQueue.push(id, s) }
    summary.newCount = r.newCount
    summary.reviewCount = r.reviewCount
    const delta = { new: r.newCount, reviews: r.reviewCount, seconds: Math.round((Date.now() - started) / 1000) }
    addTodayLog(delta)
    logQueue.push(day, delta)
    await save()
  }

  async function save() {
    saving = true
    saveFailed = !(await flushAll())
    saving = false
  }

  async function close() {
    if (saving) return
    if (!finished && results.finalize(app.progress, day).updates.length) {
      await finish()
      if (saveFailed) return // stay on the summary so the notice is seen
    }
    onClose()
  }

  function onkey(e: KeyboardEvent) {
    if (e.key === 'Enter' && needsContinue && !finished) { e.preventDefault(); next() }
    if (e.key === 'Escape') close()
  }

  const feedback = $derived(
    !answer ? null
      : answer.g === 'correct' ? { tone: 'ok', title: 'Richtig!' }
      : answer.g === 'almost' ? { tone: 'almost', title: 'Fast richtig' }
      : answer.g === 'wrong' ? { tone: 'bad', title: 'Noch nicht' }
      : { tone: 'neutral', title: 'Gut gemacht' })
</script>

<svelte:window onkeydown={onkey} />

<div class="lesson" role="dialog" aria-modal="true" aria-label="Lektion">
  <header class="top">
    <button class="icon-btn" onclick={close} aria-label="Lektion beenden"><Icon name="close" size={18} /></button>
    <div class="progress" aria-hidden="true"><span style:width="{finished ? 100 : (i / Math.max(1, steps.length)) * 100}%"></span></div>
  </header>

  <main class="stage">
    {#if finished}
      <div class="done fade-in">
        <div class="medal" aria-hidden="true">🎉</div>
        <h2 class="large-title">Bagus!</h2>
        <p class="footnote">Super gemacht – „bagus“ heißt „toll“.</p>
        <div class="stats group">
          <div class="row"><span class="grow">Neue Wörter</span><strong>{summary.newCount}</strong></div>
          <div class="row"><span class="grow">Wiederholt</span><strong>{summary.reviewCount}</strong></div>
          {#if summary.total}<div class="row"><span class="grow">Treffer</span><strong>{Math.round((summary.correct / summary.total) * 100)} %</strong></div>{/if}
        </div>
        {#if saveFailed}
          <div class="save-error" role="alert">
            <span>Nicht gespeichert – keine Verbindung? Deine Ergebnisse bleiben auf diesem Gerät und werden automatisch nachgeholt.</span>
            <button class="btn btn-secondary" onclick={save} disabled={saving}>Erneut versuchen</button>
          </div>
        {/if}
        <button class="btn btn-primary btn-block" onclick={onClose} disabled={saving}>{saving ? 'Speichere …' : 'Fertig'}</button>
      </div>
    {:else if steps.length === 0}
      <p class="footnote">Für heute ist nichts mehr offen.</p>
    {:else}
      {#key i}
        <div class="slide">
          {#if unit}
            <Roleplay {unit} {slow} onDone={() => (answer = { g: null })} />
          {:else if card && step.kind === 'intro'}
            <Intro {card} {slow} />
          {:else if card && step.kind === 'listen-pick'}
            <ListenPick {card} {pool} {slow} {onAnswer} />
          {:else if card && step.kind === 'recall'}
            <Recall {card} {pool} {slow} {onAnswer} />
          {:else if card && step.kind === 'write'}
            <Write {card} {slow} {onAnswer} />
          {:else if card && step.kind === 'speak'}
            <Speak {card} {slow} {onAnswer} />
          {:else}
            <p class="footnote">Diese Karte gibt es nicht mehr.</p>
            <button class="btn btn-secondary" onclick={next}>Weiter</button>
          {/if}
        </div>
      {/key}
    {/if}
  </main>

  {#if !finished && needsContinue}
    <footer class="sheet {feedback?.tone ?? 'neutral'}">
      {#if feedback && card && step.kind !== 'intro'}
        <div class="fb">
          <strong>{feedback.title}</strong>
          {#if answer?.g !== 'correct' && answer?.g !== null}<span><span class="ms">{card.ms}</span> – {card.de}</span>{/if}
        </div>
      {/if}
      <button class="btn btn-primary btn-block" onclick={next}>Weiter</button>
    </footer>
  {/if}
</div>

<style>
  .lesson {
    position: fixed; inset: 0; z-index: 20; background: var(--bg);
    display: grid; grid-template-rows: auto 1fr auto;
    animation: sheet-up 420ms var(--ease-spring) both;
  }
  @keyframes sheet-up { from { transform: translateY(24px); opacity: 0; } }
  .top {
    display: flex; align-items: center; gap: 14px; width: 100%; max-width: var(--maxw); margin: 0 auto;
    padding: calc(env(safe-area-inset-top) + 10px) 16px 10px;
  }
  .progress { flex: 1; height: 8px; border-radius: 4px; background: var(--fill); overflow: hidden; }
  .progress span { display: block; height: 100%; background: var(--accent); border-radius: inherit; transition: width 500ms var(--ease-spring); }
  .stage { overflow-y: auto; display: flex; justify-content: center; padding: 12px 16px 24px; }
  .slide { width: 100%; max-width: var(--maxw); margin: auto 0; animation: slide-in 380ms var(--ease-spring) both; }
  @keyframes slide-in { from { opacity: 0; transform: translateX(28px); } }
  .sheet {
    padding: 14px 16px calc(env(safe-area-inset-bottom) + 14px);
    display: grid; gap: 10px; justify-items: stretch;
    background: var(--material); backdrop-filter: blur(24px) saturate(180%); -webkit-backdrop-filter: blur(24px) saturate(180%);
    border-top: 0.5px solid var(--separator); animation: rise 360ms var(--ease-spring) both;
  }
  .sheet > * { width: 100%; max-width: var(--maxw); margin: 0 auto; }
  .sheet.ok { background: color-mix(in srgb, var(--success-soft) 70%, var(--bg)); }
  .sheet.almost { background: color-mix(in srgb, var(--warning-soft) 70%, var(--bg)); }
  .sheet.bad { background: color-mix(in srgb, var(--danger-soft) 70%, var(--bg)); }
  .sheet.ok strong { color: var(--success); }
  .sheet.almost strong { color: var(--warning); }
  .sheet.bad strong { color: var(--danger); }
  .fb { display: grid; gap: 2px; }
  .fb strong { font-size: 1.1875rem; }
  @keyframes rise { from { transform: translateY(100%); } }
  .done { display: grid; justify-items: center; gap: 10px; text-align: center; width: 100%; max-width: 420px; margin: auto 0; }
  .medal { font-size: 4.5rem; animation: pop-in 700ms var(--ease-spring) both; }
  @keyframes pop-in { from { transform: scale(0.3); opacity: 0; } }
  .stats { width: 100%; margin: 10px 0; text-align: left; }
  .save-error { display: grid; gap: 8px; width: 100%; padding: 12px; border-radius: var(--r-md); background: var(--danger-soft); color: var(--danger); }
</style>
