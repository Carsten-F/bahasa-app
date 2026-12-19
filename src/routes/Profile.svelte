<script lang="ts">
  import { introOptions, type IntroFacts } from '../lib/intro'
  import { app, updateProfile } from '../lib/state.svelte'
  import type { Settings } from '../lib/store'
  import { supabase } from '../lib/supabase'
  import { currentVoice, speak } from '../lib/voice'

  const voice = currentVoice()
  const ua = navigator.userAgent
  const isWindows = /Windows/.test(ua)
  const isApple = /iPhone|iPad|Macintosh/.test(ua)

  let facts = $state<IntroFacts>({ name: '', ...app.profile.intro })
  let saved = $state('')
  let error = $state('')
  let email = $state('')
  supabase.auth.getUser().then(r => (email = r.data.user?.email ?? ''))

  async function save(next: { intro?: IntroFacts; settings?: Settings }) {
    error = ''
    try {
      await updateProfile({ ...app.profile, ...next })
      saved = 'Gespeichert'
      setTimeout(() => (saved = ''), 1500)
    } catch (e) {
      error = e instanceof Error ? e.message : String(e)
    }
  }

  const num = (v: string) => (v === '' ? undefined : Number(v))
</script>

<div class="page fade-in">
  <h1 class="large-title">Profil</h1>

  <h2 class="group-header">Meine Vorstellung</h2>
  <form class="group" onsubmit={e => { e.preventDefault(); save({ intro: { ...facts } }) }}>
    <label class="row"><span class="grow">Name</span>
      <input class="inline" bind:value={facts.name} placeholder="Carsten" autocomplete="given-name" /></label>
    <label class="row"><span class="grow">Herkunft</span>
      <select class="inline" bind:value={facts.country}>
        <option value={undefined}>–</option>
        {#each introOptions.country as o}<option value={o.id}>{o.de}</option>{/each}
      </select></label>
    <label class="row"><span class="grow">Beruf</span>
      <select class="inline" bind:value={facts.job}>
        <option value={undefined}>–</option>
        {#each introOptions.job as o}<option value={o.id}>{o.de}</option>{/each}
      </select></label>
    <label class="row"><span class="grow">Familie</span>
      <select class="inline" bind:value={facts.family}>
        <option value={undefined}>–</option>
        {#each introOptions.family as o}<option value={o.id}>{o.de}</option>{/each}
      </select></label>
    <label class="row"><span class="grow">Kinder</span>
      <input class="inline num" type="number" min="0" max="20" inputmode="numeric" value={facts.children ?? ''}
        oninput={e => (facts.children = num(e.currentTarget.value))} /></label>
    <label class="row"><span class="grow">Wohnort</span>
      <input class="inline" bind:value={facts.city} placeholder="Kuala Lumpur" /></label>
    <label class="row"><span class="grow">In Malaysia seit</span>
      <input class="inline num" type="number" min="1950" max="2100" inputmode="numeric" value={facts.sinceYear ?? ''}
        oninput={e => (facts.sinceYear = num(e.currentTarget.value))} /></label>
    <div class="row"><button class="btn btn-secondary btn-block" disabled={!facts.name?.trim()}>Vorstellung speichern</button></div>
  </form>
  <p class="footnote group-footer">Daraus entstehen deine eigenen Sätze, z. B. „Nama saya {facts.name || 'Carsten'}.“ Sie kommen in die nächsten Lektionen.</p>

  <h2 class="group-header">Lernen</h2>
  <div class="group">
    <div class="row">
      <span class="grow">Neue Wörter pro Tag</span>
      <div class="seg" role="radiogroup" aria-label="Neue Wörter pro Tag">
        {#each [3, 5, 8] as n}
          <button role="radio" aria-checked={app.profile.settings.newPerDay === n} class:on={app.profile.settings.newPerDay === n}
            onclick={() => save({ settings: { ...app.profile.settings, newPerDay: n as 3 | 5 | 8 } })}>{n}</button>
        {/each}
      </div>
    </div>
    <label class="row">
      <span class="grow">Langsamer sprechen</span>
      <input type="checkbox" class="switch" checked={app.profile.settings.slowSpeech}
        onchange={e => save({ settings: { ...app.profile.settings, slowSpeech: e.currentTarget.checked } })} />
    </label>
  </div>

  <h2 class="group-header">Stimme</h2>
  <div class="group">
    {#await voice then v}
      <button class="row" onclick={() => speak('Selamat datang ke Malaysia.', { slow: app.profile.settings.slowSpeech })}>
        <span class="grow">
          <span class="headline">{v.voice?.name ?? 'Keine passende Stimme'}</span>
          <span class="footnote block">
            {#if v.quality === 'ms'}Malaysische Stimme – perfekt.
            {:else if v.quality === 'id'}Indonesische Stimme – die Aussprache weicht leicht ab.
            {:else}Dieses Gerät hat keine malaiische Stimme.{/if}
          </span>
        </span>
        <span class="value">Testen</span>
      </button>
      {#if v.quality !== 'ms'}
        <div class="row footnote help">
          {#if isWindows}
            Windows: Einstellungen → Zeit und Sprache → Sprache und Region → „Sprache hinzufügen“ → Malaiisch, mit Sprachausgabe. Danach Chrome neu starten.
          {:else if isApple}
            iPhone/Mac: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Malaiisch → Stimme laden.
          {:else}
            Android: Einstellungen → Sprachausgabe → Google-Sprachausgabe → Sprachdaten installieren → Malaiisch.
          {/if}
        </div>
      {/if}
    {/await}
  </div>

  <h2 class="group-header">Konto</h2>
  <div class="group">
    <div class="row"><span class="grow">Angemeldet als</span><span class="value">{email}</span></div>
    <button class="row danger" onclick={() => supabase.auth.signOut()}>Abmelden</button>
  </div>

  <div class="toast" class:show={saved || error} class:err={error} role="status">{error || saved}</div>
</div>

<style>
  .inline { border: 0; background: none; text-align: right; color: var(--label-2); outline: none; min-width: 0; max-width: 55%; padding: 6px 0; }
  .inline:focus { color: var(--label); }
  .num { width: 80px; }
  select.inline { appearance: none; cursor: pointer; }
  .block { display: block; }
  .help { line-height: 1.4; }
  .danger { color: var(--danger); justify-content: center; }
  .seg { display: inline-flex; background: var(--fill); border-radius: 9px; padding: 2px; }
  .seg button { border: 0; background: none; min-width: 44px; height: 30px; border-radius: 7px; font-weight: 600; font-size: 0.875rem; transition: background-color 200ms, box-shadow 200ms; }
  .seg button.on { background: var(--surface); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12); }
  .switch {
    appearance: none; width: 51px; height: 31px; border-radius: 999px; background: var(--fill-strong); position: relative;
    transition: background-color 250ms; cursor: pointer; flex: none;
  }
  .switch::after {
    content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: white;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2); transition: transform 300ms var(--ease-spring);
  }
  .switch:checked { background: var(--success); }
  .switch:checked::after { transform: translateX(20px); }
  .toast {
    position: fixed; left: 50%; bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 16px); transform: translate(-50%, 20px);
    padding: 10px 18px; border-radius: 999px; background: var(--material); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15); font-weight: 600; font-size: 0.9375rem; opacity: 0; pointer-events: none;
    transition: opacity 250ms, transform 350ms var(--ease-spring);
  }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }
  .toast.err { color: var(--danger); }
</style>
