<script lang="ts">
  import { supabase } from '../lib/supabase'

  let step = $state<'email' | 'code'>('email')
  let email = $state(localStorage.getItem('belajar:last-email') ?? '')
  let code = $state('')
  let busy = $state(false)
  let error = $state('')

  function message(e: { message: string; status?: number } | null): string {
    if (!e) return ''
    const m = e.message.toLowerCase()
    if (m.includes('expired') || m.includes('invalid')) return 'Der Code ist abgelaufen oder falsch. Fordere einen neuen an.'
    if (m.includes('rate') || e.status === 429) return 'Zu viele Versuche. Bitte warte ein paar Minuten.'
    if (m.includes('fetch')) return 'Keine Verbindung. Bitte prüfe dein Internet.'
    return e.message
  }

  async function sendCode(ev: SubmitEvent) {
    ev.preventDefault()
    busy = true; error = ''
    const { error: e } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    busy = false
    if (e) { error = message(e); return }
    localStorage.setItem('belajar:last-email', email.trim())
    step = 'code'
  }

  async function verify(ev?: SubmitEvent) {
    ev?.preventDefault()
    if (code.length < 6) return
    busy = true; error = ''
    const { error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    busy = false
    if (e) error = message(e)
  }

  $effect(() => { if (/^\d{6}$/.test(code)) verify() })
</script>

<main class="login">
  <div class="hero fade-in">
    <div class="logo" aria-hidden="true">B</div>
    <h1 class="large-title">Belajar</h1>
    <p class="footnote">Jeden Tag ein paar Minuten Bahasa&nbsp;Melayu.</p>
  </div>

  {#if step === 'email'}
    <form class="card fade-in" onsubmit={sendCode}>
      <label class="visually-hidden" for="email">E-Mail</label>
      <input id="email" class="field" type="email" autocomplete="email" inputmode="email" required
        placeholder="E-Mail-Adresse" bind:value={email} />
      <button class="btn btn-primary btn-block" disabled={busy || !email.includes('@')}>
        {busy ? 'Sende …' : 'Code senden'}
      </button>
      <p class="footnote">Du bekommst einen 6-stelligen Code per E-Mail. Danach bleibst du auf diesem Gerät angemeldet.</p>
    </form>
  {:else}
    <form class="card fade-in" onsubmit={verify}>
      <p class="footnote">Code gesendet an <strong>{email}</strong></p>
      <label class="visually-hidden" for="code">Code</label>
      <input id="code" class="field code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
        placeholder="000000" bind:value={code} />
      <button class="btn btn-primary btn-block" disabled={busy || code.length < 6}>{busy ? 'Prüfe …' : 'Anmelden'}</button>
      <button type="button" class="btn btn-plain" onclick={() => { step = 'email'; code = ''; error = '' }}>Andere E-Mail oder neuer Code</button>
    </form>
  {/if}

  {#if error}<p class="error" role="alert">{error}</p>{/if}
</main>

<style>
  .login {
    min-height: 100dvh; max-width: 400px; margin: 0 auto;
    display: flex; flex-direction: column; justify-content: center; gap: 28px;
    padding: calc(env(safe-area-inset-top) + 24px) 20px calc(env(safe-area-inset-bottom) + 24px);
  }
  .hero { text-align: center; display: grid; justify-items: center; gap: 8px; }
  .logo {
    width: 84px; height: 84px; border-radius: 22px; display: grid; place-items: center;
    background: linear-gradient(160deg, #2fd27c, #0a8f5b); color: white;
    font: 700 2.6rem/1 var(--font-display); letter-spacing: -0.04em;
    box-shadow: 0 10px 30px rgba(10, 143, 91, 0.35); margin-bottom: 8px;
  }
  .card { display: grid; gap: 12px; }
  .code { text-align: center; font-size: 1.75rem; letter-spacing: 0.4em; font-variant-numeric: tabular-nums; }
  .error { margin: 0; padding: 12px 14px; border-radius: var(--r-md); background: var(--danger-soft); color: var(--danger); font-size: 0.9375rem; }
</style>
