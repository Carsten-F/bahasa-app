<script lang="ts">
  import type { Session } from '@supabase/supabase-js'
  import { configured, supabase } from './lib/supabase'
  import { app, loadAll } from './lib/state.svelte'
  import { unlockSpeech } from './lib/voice'
  import TabBar, { type Tab } from './lib/ui/TabBar.svelte'
  import Login from './routes/Login.svelte'
  import Today from './routes/Today.svelte'
  import Words from './routes/Words.svelte'
  import Profile from './routes/Profile.svelte'
  import Lesson from './routes/Lesson.svelte'

  let session = $state<Session | null | undefined>(undefined)
  let tab = $state<Tab>('today')
  let lesson = $state(false)

  supabase.auth.getSession().then(({ data }) => (session = data.session))
  supabase.auth.onAuthStateChange((_e, s) => {
    const changedUser = s?.user.id !== session?.user.id
    session = s
    if (s && changedUser) loadAll()
  })
  $effect(() => { if (session) loadAll() })

  function start() {
    unlockSpeech()
    lesson = true
  }
</script>

{#if !configured}
  <main class="page"><h1 class="title">Supabase ist nicht eingerichtet</h1>
    <p class="footnote">VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY fehlen.</p></main>
{:else if session === undefined}
  <div class="splash" aria-hidden="true"></div>
{:else if !session}
  <Login />
{:else}
  {#if app.loading && !Object.keys(app.progress).length}
    <div class="splash" aria-busy="true"></div>
  {:else if tab === 'today'}
    <Today onStart={start} />
  {:else if tab === 'words'}
    <Words />
  {:else}
    <Profile />
  {/if}
  <TabBar bind:tab />
  {#if lesson}<Lesson onClose={() => (lesson = false)} />{/if}
{/if}

<style>
  .splash { min-height: 100dvh; }
</style>
