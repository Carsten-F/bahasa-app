# Bahasa-Lern-App „Belajar“ – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** Eine installierbare Web-App (PWA), mit der Carsten täglich in 5–10 Minuten Malaysia-Malaiisch lernt: Wörter mit Bild, Ton, Nachsprechen und Schreiben, Wiederholungen nach Vergessenskurve, feste Rollenspiele, Login per E-Mail-Code, Lernstand synchron über Supabase.

**Architektur:** Statisches Svelte-Frontend auf GitHub Pages. Die Lerninhalte sind als JSON mitgebündelt. Die Lernlogik besteht aus reinen TypeScript-Modulen mit Vitest-Tests: Abstände, Antwortvergleich, Stimmwahl, Sitzungsaufbau, Vorstellungssätze. Supabase übernimmt nur Login und drei Tabellen mit Row Level Security. Sprachausgabe und -erkennung laufen über die Web-Speech-API des Geräts.

**Tech Stack:** Vite, Svelte 5, TypeScript, Vitest, @supabase/supabase-js v2, vite-plugin-pwa, GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-19-bahasa-app-design.md`

## Globale Vorgaben

- Projektordner: `C:\Users\carst\Projekte\bahasa-app`; alle Pfade unten relativ dazu.
- Sprache der Inhalte: **Bahasa Melayu (Malaysia, ms-MY)**, nie Indonesisch (z. B. `awak`/`wang`/`kereta`/`pejabat` statt `kamu`/`uang`/`mobil`/`kantor`).
- Ziel-Browser: **Chrome und Safari** (Windows, Mac, iPhone, Android). Kein Edge-spezifischer Code.
- Adresse: `https://carsten-f.github.io/bahasa-app/` → Vite `base: '/bahasa-app/'`, PWA `scope`/`start_url` `/bahasa-app/`.
- GitHub-Account **Carsten-F** (`gh auth switch -u Carsten-F` vor jedem Push prüfen), öffentliches Repo `bahasa-app`.
- Supabase: **nur** Organisation von carsten@nusatani.com. Niemals in der Org „carstenfritz2009@gmail.com's Org“ anlegen. Projektname `bahasa-app`. Vor dem Anlegen `get_cost` zeigen und Carstens Ja abwarten.
- Login: E-Mail-Einmalcode (6 Ziffern) mit `signInWithOtp` + `verifyOtp({ type: 'email' })`, kein Magic Link. Sitzung bleibt gespeichert (`persistSession: true`).
- Keine Geheimnisse im Repo. Nur Supabase-URL und Publishable/Anon-Key über `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
- Neue Karten pro Tag: Standard **5**, wählbar 3/5/8. Wiederholungen pro Sitzung: höchstens **20**.
- Datumswerte (`due_on`, `day`) sind **lokale Kalendertage des Geräts** als `YYYY-MM-DD`, nicht UTC.
- Gestaltung: Apple-Stil laut Spec 6.6; beim UI-Bau die Skills `apple-design`, `impeccable` und `emil-design-eng` laden. Antwortflächen mindestens 44 px, Dunkelmodus, `prefers-reduced-motion`.
- Oberflächentexte auf Deutsch.

## Review-Fokus

1. **Android meldet Stimmsprachen als `ms_MY`** (Unterstrich) oder `ms`: Die Stimmwahl muss sie trotzdem als Malaiisch erkennen. Test in Task 3.
2. **`speechSynthesis.getVoices()` ist beim ersten Aufruf leer** (Chrome, Safari): Die Stimmen müssen nach `voiceschanged` oder spätestens nach 1,5 s Timeout geladen sein, sonst sieht man fälschlich „keine Stimme“. Test in Task 3.
3. **Tageswechsel in Malaysia (UTC+8):** Eine Lektion um 07:30 Ortszeit (= 23:30 UTC am Vortag) zählt für den lokalen Tag. Test in Task 2.
4. **Mikrofon verweigert oder keine Spracherkennung** (Safari, Homescreen-App): Der Nachsprech-Schritt darf die Lektion nie blockieren. Er fällt zurück auf Aufnahme ohne Bewertung oder, ohne Mikrofon, auf „Überspringen“. Test in Task 8.
5. **Speichern schlägt fehl** (offline, Token abgelaufen): Ergebnisse bleiben in der Warteschlange, es erscheint ein sichtbarer Hinweis mit „Erneut versuchen“, nichts geht still verloren. Test in Task 6.

---

### Task 1: Projektgerüst, Inhaltsformat und Inhaltsprüfung

**Files:**
- Create: Vite-Svelte-TS-Gerüst (`package.json`, `vite.config.ts`, `src/main.ts`, `src/App.svelte`, `index.html`, `.gitignore`, `.env.example`)
- Create: `src/lib/content/types.ts`, `src/lib/content/index.ts`, `src/lib/content/validate.ts`
- Create: `content/stufe1/01-salam.json` (Beispieleinheit, 5 Karten + Rollenspiel)
- Test: `src/lib/content/validate.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Card = { id: string; ms: string; de: string; emoji: string;
    beispiel_ms: string; beispiel_de: string; alt?: string[]; hinweis?: string; tags?: string[] };
  type RoleplayLine = { speaker: 'app' | 'user'; ms: string; de: string; choices?: { ms: string; de: string; correct: boolean }[] };
  type Unit = { id: string; stufe: 1 | 2; order: number; title: string; cards: Card[]; roleplay: { title: string; lines: RoleplayLine[] } };
  function validateUnits(units: Unit[]): string[]   // leere Liste = gültig
  const units: Unit[]                                // aus content/stufe*/ *.json per import.meta.glob, sortiert nach stufe, order
  function cardById(id: string): Card | undefined
  ```

- [ ] **Step 1:** `npm create vite@latest . -- --template svelte-ts`, dann `npm i -D vitest` und `npm i @supabase/supabase-js`. In `vite.config.ts` `base: '/bahasa-app/'` und `test: { environment: 'node' }` setzen. `git init`, Spec und Plan mit committen.
- [ ] **Step 2: Failing tests** in `validate.test.ts`:
  - `validateUnits(units)` liefert `[]` für den echten Inhalt.
  - Doppelte Karten-ID über zwei Einheiten → Fehlertext enthält die ID.
  - Leeres `ms` oder `de` → Fehler.
  - Indonesische Warnwörter als ganzes Wort in `ms`, `beispiel_ms` oder Rollenspiel-`ms` → Fehler, der das Wort nennt. Liste: `kamu, uang, mobil, kantor, sepatu, gimana, nggak, enggak, sih, banget`.
  - Rollenspielzeile `speaker:'user'` mit `choices` ohne genau eine `correct:true` → Fehler.
- [ ] **Step 3:** Run `npx vitest run src/lib/content` → FAIL.
- [ ] **Step 4:** `validate.ts`, `index.ts` und die Beispieleinheit `01-salam.json` umsetzen (Selamat pagi, Terima kasih, Sama-sama, Apa khabar?, Khabar baik).
- [ ] **Step 5:** Run `npx vitest run src/lib/content` → PASS. Commit `feat: content format and validator`.

### Task 2: Abstände (SM-2) und lokales Datum

**Files:**
- Create: `src/lib/srs.ts`, `src/lib/date.ts`
- Test: `src/lib/srs.test.ts`, `src/lib/date.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Grade = 'correct' | 'almost' | 'wrong';
  type CardState = { ease: number; interval_days: number; due_on: string; reps: number; lapses: number };
  function newCardState(today: string): CardState          // ease 2.5, interval 0, due today, reps 0, lapses 0
  function review(s: CardState, g: Grade, today: string): CardState
  function localDay(d: Date, tzOffsetMinutes?: number): string   // Standard: Gerätezeitzone
  function addDays(day: string, n: number): string
  ```
- Regeln: q = correct→4, almost→3, wrong→1. `ease = max(1.3, ease + 0.1 - (5-q)*(0.08 + (5-q)*0.02))`. Bei `wrong`: reps 0, lapses+1, interval 1, **due = today** (am selben Tag wieder dran). Sonst reps+1. Intervall: reps 1 → 1, reps 2 → 6, danach `round(interval * ease)`. due = today + interval.

- [ ] **Step 1: Failing tests:**
  - `review(newCardState('2026-12-19'), 'correct', '2026-12-19')` → `{interval_days:1, due_on:'2026-12-20', reps:1, ease:2.5}`.
  - Zweites `correct` am 2026-12-20 → interval 6, due `2026-12-26`.
  - Drittes `correct` → interval 15 (round(6×2.5)).
  - `almost` senkt ease um 0.14 (2.5 → 2.36).
  - `wrong` nach drei Erfolgen → reps 0, lapses 1, interval 1, due = today, ease 1.96.
  - ease fällt nie unter 1.3.
  - `localDay(new Date('2026-12-18T23:30:00Z'), 480)` → `'2026-12-19'` (Review-Fokus 3).
  - `addDays('2026-12-30', 3)` → `'2027-01-02'`.
- [ ] **Step 2:** Run `npx vitest run src/lib/srs src/lib/date` → FAIL.
- [ ] **Step 3:** Umsetzen.
- [ ] **Step 4:** Run → PASS. Commit `feat: SM-2 scheduling and local dates`.

### Task 3: Antwortvergleich und Stimmwahl

**Files:**
- Create: `src/lib/match.ts`, `src/lib/voice.ts`
- Test: `src/lib/match.test.ts`, `src/lib/voice.test.ts`

**Interfaces:**
- Produces:
  ```ts
  function normalize(s: string): string                       // klein, ohne Satzzeichen/Diakritika, Leerraum zusammengefasst
  function grade(input: string, targets: string[]): Grade      // targets = [card.ms, ...card.alt]
  type VoicePick = { voice: SpeechSynthesisVoice | null; quality: 'ms' | 'id' | 'none' };
  function pickVoice(voices: Pick<SpeechSynthesisVoice,'lang'|'name'|'localService'>[]): VoicePick
  function loadVoices(synth?: SpeechSynthesis, timeoutMs?: number): Promise<SpeechSynthesisVoice[]>  // Standard 1500
  function speak(text: string, opts?: { slow?: boolean }): Promise<void>   // rate 0.9 normal, 0.6 langsam, lang 'ms-MY'
  ```
- `grade`: gleich nach `normalize` → `correct`; Levenshtein-Ähnlichkeit ≥ 0.8 → `almost`; sonst `wrong`. Bester Wert über alle targets.
- `pickVoice`-Reihenfolge: `ms-MY` → beliebiges `ms*` → `id-ID`/`id*` → none. `lang` wird vorher `_`→`-` und kleingeschrieben verglichen. Bei Gleichstand zuerst lokale Stimmen (`localService: true`).

- [ ] **Step 1: Failing tests:**
  - `grade('selamat pagi', ['Selamat pagi!'])` → `correct`.
  - `grade('selamat pagy', ['Selamat pagi'])` → `almost`.
  - `grade('terima kasih', ['Selamat pagi'])` → `wrong`.
  - `grade('khabar baik', ['Baik', 'Khabar baik'])` → `correct`.
  - `pickVoice([{lang:'ms_MY',name:'x',localService:true}]).quality` → `'ms'` (Review-Fokus 1).
  - `pickVoice([{lang:'id-ID',…},{lang:'ms-MY',…}])` wählt ms-MY.
  - Nur `en-US` → `{voice:null, quality:'none'}`.
  - `loadVoices` mit Fake-Synth (erst `[]`, dann `voiceschanged`) liefert die Liste; ohne Event nach Timeout `[]` (Review-Fokus 2).
- [ ] **Step 2:** Run `npx vitest run src/lib/match src/lib/voice` → FAIL.
- [ ] **Step 3:** Umsetzen. `speak` ist ein dünner Wrapper ohne Test.
- [ ] **Step 4:** Run → PASS. Commit `feat: answer grading and voice selection`.

### Task 4: Sitzungsaufbau

**Files:**
- Create: `src/lib/session.ts`
- Test: `src/lib/session.test.ts`

**Interfaces:**
- Consumes: `Unit`, `Card` (Task 1); `CardState`, `Grade` (Task 2).
- Produces:
  ```ts
  type ExerciseKind = 'intro' | 'listen-pick' | 'speak' | 'write' | 'recall';  // recall = deutsch → malaiisch wählen
  type Step = { kind: ExerciseKind; cardId: string } | { kind: 'roleplay'; unitId: string };
  type Progress = Record<string, CardState>;                  // key = cardId
  function buildSession(p: { units: Unit[]; progress: Progress; today: string; newPerDay: number; newDoneToday: number; extraCards?: Card[] }): Step[]
  function requeue(steps: Step[], index: number, counts: Map<string, number>): Step[]  // höchstens 2× pro Karte
  function currentUnit(units: Unit[], progress: Progress): Unit | null
  ```
- Reihenfolge: (1) fällige Karten (`due_on <= today`), älteste zuerst, höchstens 20, je ein Schritt mit rotierender Übungsart aus `listen-pick | recall | write | speak` (Index der Karte mod 4). (2) `max(0, newPerDay - newDoneToday)` neue Karten aus `currentUnit` (erste Einheit mit ungelernten Karten, `extraCards` = persönliche Vorstellungskarten zuerst), je vier Schritte `intro, listen-pick, speak, write`. (3) Ist danach jede Karte der Einheit gelernt, folgt `{kind:'roleplay'}`.

- [ ] **Step 1: Failing tests:**
  - 25 fällige Karten → genau 20 Wiederholungsschritte, die älteste zuerst.
  - Keine fälligen, keine gelernten, newPerDay 5 → 20 Schritte, der erste `intro`.
  - `newDoneToday: 5` → keine neuen Schritte.
  - Letzte ungelernte Karte einer Einheit → Session endet mit `roleplay` dieser Einheit.
  - `requeue` hängt eine falsche Karte hinten an, beim dritten Mal nicht mehr.
- [ ] **Step 2:** Run `npx vitest run src/lib/session` → FAIL.
- [ ] **Step 3:** Umsetzen.
- [ ] **Step 4:** Run → PASS. Commit `feat: daily session builder`.

### Task 5: Persönliche Vorstellungssätze

**Files:**
- Create: `content/intro-options.json`, `src/lib/intro.ts`
- Test: `src/lib/intro.test.ts`

**Interfaces:**
- Consumes: `Card` (Task 1).
- Produces:
  ```ts
  type IntroFacts = { name: string; country?: string; job?: string; family?: string; children?: number;
    city?: string; sinceYear?: number };              // country/job/family = Options-IDs
  type IntroOption = { id: string; de: string; ms: string };   // ms ist der fertige Satz ohne Platzhalter oder mit {n}
  function introCards(f: IntroFacts): Card[]          // IDs 'intro-name', 'intro-country', …; emoji 🙋
  ```
- Feste Satzvorlagen (exakt): `Nama saya {name}.` · `Saya berasal dari {country.ms}.` · `{job.ms}` · `{family.ms}` · `Saya ada {children} orang anak.` · `Saya tinggal di {city}.` · `Saya sudah tinggal di Malaysia sejak {sinceYear}.`. `children` 0 → `Saya belum ada anak.`. Die Options-Liste enthält mindestens die Länder `de`→Jerman, `at`→Austria, `ch`→Switzerland; Berufe z. B. `Saya seorang usahawan.`, `Saya bekerja di ladang.`, `Saya seorang pengurus.`; Familie: `Saya sudah berkahwin.`, `Saya belum berkahwin.`.

- [ ] **Step 1: Failing tests:**
  - `introCards({name:'Carsten', country:'de'})` → zwei Karten, `ms` `'Nama saya Carsten.'` und `'Saya berasal dari Jerman.'`.
  - `children: 2` → `'Saya ada 2 orang anak.'`; `children: 0` → `'Saya belum ada anak.'`.
  - Name mit Leerraum `'  Carsten '` → `'Nama saya Carsten.'`.
  - Unbekannte Options-ID → Karte entfällt, keine Exception.
  - Alle `ms` der Options-Datei bestehen die Warnwortprüfung aus Task 1.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Umsetzen. **Step 4:** Run → PASS. Commit `feat: personal introduction cards`.

### Task 6: Supabase-Projekt, Schema und Datenzugriff

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `src/lib/supabase.ts`, `src/lib/store.ts`, `.env.local` (nicht committen)
- Test: `src/lib/store.test.ts`

**Interfaces:**
- Consumes: `CardState` (Task 2), `Progress` (Task 4), `IntroFacts` (Task 5).
- Produces:
  ```ts
  const supabase: SupabaseClient
  type ProgressRow = CardState & { card_id: string };
  type Settings = { newPerDay: 3 | 5 | 8; slowSpeech: boolean };
  type Profile = { display_name: string; intro: IntroFacts | null; settings: Settings };
  function loadProgress(): Promise<Progress>
  function loadProfile(): Promise<Profile>
  function saveProfile(p: Profile): Promise<void>
  function createSaveQueue(write: (rows: ProgressRow[]) => Promise<void>): {
    push(cardId: string, s: CardState): void; flush(): Promise<boolean>; pending(): number }
  function logDay(day: string, delta: { new: number; reviews: number; seconds: number }): Promise<void>
  function streak(days: string[], today: string): number
  ```
- Schema (exakt):
  - `profiles(user_id uuid pk references auth.users on delete cascade, display_name text not null default '', intro jsonb, settings jsonb not null default '{"newPerDay":5,"slowSpeech":false}', updated_at timestamptz default now())`
  - `card_progress(user_id uuid references auth.users on delete cascade, card_id text, ease real not null, interval_days int not null, due_on date not null, reps int not null, lapses int not null, updated_at timestamptz default now(), primary key(user_id, card_id))`
  - `daily_log(user_id uuid references auth.users on delete cascade, day date, new_count int not null default 0, review_count int not null default 0, seconds int not null default 0, primary key(user_id, day))`
  - RLS an auf allen drei. Policies für select/insert/update/delete jeweils `using (user_id = (select auth.uid()))` bzw. `with check (…)`. `user_id` default `auth.uid()`.
  - `logDay` per RPC `log_day(p_day date, p_new int, p_reviews int, p_seconds int)` (security invoker, upsert mit Addition).

- [ ] **Step 1:** Mit Supabase-MCP `list_organizations` prüfen: Es muss eine nusatani-Organisation sichtbar sein. Wenn nicht: **stoppen** und Carsten bitten, den Connector umzustellen. Dann `get_cost` (type project) zeigen, Carstens Ja abwarten, Projekt `bahasa-app` in Region `ap-southeast-1` (Singapur, nah an Malaysia) anlegen.
- [ ] **Step 2:** Migration mit `apply_migration` einspielen, danach `get_advisors` (security) → keine Warnung zu RLS.
- [ ] **Step 3:** Carsten muss im Dashboard zwei Dinge selbst einstellen (über MCP nicht möglich), Anleitung im Chat geben: *Authentication → Email Templates → Magic Link*: Text mit `{{ .Token }}`. *Authentication → URL Configuration*: Site URL `https://carsten-f.github.io/bahasa-app/`. URL und Anon-Key per `get_project_url`/`get_publishable_keys` in `.env.local` und als GitHub-Variablen.
- [ ] **Step 4: Failing tests** (`store.test.ts`, nur die reine Logik):
  - `createSaveQueue` mit `write`, das einmal wirft: `flush()` → `false`, `pending()` bleibt 1; zweiter `flush()` mit funktionierendem `write` → `true`, `pending()` 0 (Review-Fokus 5).
  - Zweimal `push` derselben Karte → nur der letzte Stand wird geschrieben.
  - `streak(['2026-12-17','2026-12-18','2026-12-19'], '2026-12-19')` → 3; mit `today '2026-12-20'` → 3 (heute noch offen); `today '2026-12-21'` → 0.
- [ ] **Step 5:** Run `npx vitest run src/lib/store` → FAIL. **Step 6:** Umsetzen. **Step 7:** Run → PASS.
- [ ] **Step 8:** Mit `execute_sql` prüfen, dass ein Insert ohne Login (Rolle `anon`) in `card_progress` scheitert. Commit `feat: supabase schema and data access`.

### Task 7: Design-Grundlage, App-Gerüst und Login

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/base.css`, `src/lib/ui/TabBar.svelte`, `src/lib/ui/Button.svelte`, `src/lib/ui/ProgressRing.svelte`, `src/routes/Login.svelte`, `src/routes/Today.svelte`, `src/routes/Words.svelte`, `src/routes/Profile.svelte`
- Modify: `src/App.svelte`

**Interfaces:**
- Consumes: `supabase`, `loadProfile`, `saveProfile`, `streak` (Task 6); `units`, `currentUnit` (Tasks 1, 4); `IntroFacts` und Optionen (Task 5); `loadVoices`, `pickVoice` (Task 3).
- Produces: `App.svelte` mit `let tab = $state<'today'|'words'|'profile'>('today')`; zeigt `Login` ohne Sitzung (`supabase.auth.onAuthStateChange`), sonst die Tabs. `Today` ruft `onStart(): void` auf, das die Lektion (Task 8) öffnet.

- [ ] **Step 1:** Skills `apple-design`, `impeccable` und `emil-design-eng` laden. Tokens festlegen: Systemschrift-Stack `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif`, Akzent tropisches Grün (hell/dunkel), gruppierte Flächen, Radien, Federkurven, `prefers-color-scheme` und `prefers-reduced-motion`. `env(safe-area-inset-*)` für iPhone.
- [ ] **Step 2:** `Login.svelte`: E-Mail-Feld → „Code senden“ (`signInWithOtp({ email, options:{ shouldCreateUser:true } })`) → 6-stelliges Codefeld (`inputmode="numeric" autocomplete="one-time-code"`) → `verifyOtp`. Fehler sichtbar und deutsch („Code abgelaufen, neuen anfordern“).
- [ ] **Step 3:** `Today.svelte` nach Spec-Skizze 6.6: Ring, Serie 🔥, Zahl der Wiederholungen und neuen Wörter, Start-Knopf, Fortschritt der aktuellen Einheit. `Words.svelte`: Liste der Einheiten mit gelernten Karten, Tippen spielt das Wort ab. `Profile.svelte`: Vorstellungsangaben (Auswahllisten + Name/Stadt/Zahlen), neue Karten pro Tag 3/5/8, langsame Sprache, Stimmstatus aus `pickVoice` (bei `id`: Hinweis „Indonesische Stimme – Aussprache weicht leicht ab“, bei `none`: kurze Anleitung), Abmelden.
- [ ] **Step 4: Prüfen:** `npm run dev`, im Browser-Pane Login mit carsten@nusatani.com (Carsten gibt den Code selbst ein), Neuladen → bleibt angemeldet. Screenshots in Hell und Dunkel, Breite 375 px und 1280 px. `npm run build` ohne Fehler. Commit `feat: app shell, design tokens and login`.

### Task 8: Übungen und Lektionsablauf

**Files:**
- Create: `src/lib/exercises/Intro.svelte`, `ListenPick.svelte`, `Recall.svelte`, `Speak.svelte`, `Write.svelte`, `src/lib/recorder.ts`, `src/lib/recognize.ts`, `src/routes/Lesson.svelte`
- Test: `src/lib/recognize.test.ts`

**Interfaces:**
- Consumes: `buildSession`, `requeue`, `Step` (Task 4); `review`, `newCardState`, `localDay` (Task 2); `grade`, `speak` (Task 3); `createSaveQueue`, `logDay` (Task 6); `introCards` (Task 5).
- Produces:
  ```ts
  type SpeakMode = 'recognize' | 'record-only' | 'skip';
  function speakMode(env: { hasRecognition: boolean; hasMediaRecorder: boolean; micDenied: boolean }): SpeakMode
  function recognizeOnce(lang?: string, timeoutMs?: number): Promise<string | null>   // 'ms-MY', 6000
  function record(maxMs?: number): Promise<Blob | null>                               // 5000
  ```
  Jede Übungskomponente meldet `onDone(g: Grade)`. Eine Auswahlübung zieht 3 Ablenker aus derselben Einheit.

- [ ] **Step 1: Failing tests** (`recognize.test.ts`, Review-Fokus 4):
  - `speakMode({hasRecognition:true, hasMediaRecorder:true, micDenied:false})` → `'recognize'`.
  - Ohne Erkennung → `'record-only'`; `micDenied:true` → `'skip'`; ohne beides → `'skip'`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Umsetzen (Erkennung über `window.SpeechRecognition ?? window.webkitSpeechRecognition`). **Step 4:** Run → PASS.
- [ ] **Step 5:** Komponenten bauen. `Intro` spielt das Wort automatisch einmal ab und hat einen Knopf für langsam. `Speak` zeigt Aufnehmen → beide Abspielknöpfe (Vorlage / ich) → erkannter Text + Bewertung. Im Modus `record-only` wird nicht bewertet (zählt als `correct`), bei `skip` gibt es einen „Weiter“-Knopf. `record-only`/`skip` gehen nicht in die SRS-Bewertung ein, nur in den Fortschritt der Lektion. `Write` hat Tastatur-Fokus und reagiert auf Enter.
- [ ] **Step 6:** `Lesson.svelte`: Schritte abarbeiten. Nach jedem bewerteten Schritt `review()` → `queue.push()`. Bei `wrong` `requeue`. Am Ende `flush()` + `logDay`. Schlägt `flush` fehl: Banner „Nicht gespeichert – Erneut versuchen“. Tastatur 1–4, Leertaste, Enter. Animierter Fortschrittsbalken oben, Abschluss-Bildschirm mit Zusammenfassung.
- [ ] **Step 7: Prüfen** im Browser-Pane: eine ganze Lektion mit der Beispieleinheit, Wiederholung am Folgetag (durch Setzen von `due_on` in der DB) erscheint, Offline-Simulation → Banner, danach erneut versuchen → gespeichert. Commit `feat: exercises and lesson flow`.

### Task 9: Rollenspiele

**Files:**
- Create: `src/lib/exercises/Roleplay.svelte`
- Modify: `src/routes/Lesson.svelte` (Schritt `roleplay`)

**Interfaces:**
- Consumes: `Unit.roleplay` (Task 1), `speak`, `speakMode`, `recognizeOnce`, `grade`.

- [ ] **Step 1:** Chat-artige Ansicht im Stil von iMessage: App-Zeilen links, werden vorgelesen; Benutzer-Zeilen mit Auswahlkarten. Nach richtiger Wahl wird der Satz nachgesprochen, wie in `Speak` (gleiche Modi). Falsche Wahl zeigt kurz die richtige Antwort und erklärt sie auf Deutsch.
- [ ] **Step 2: Prüfen** mit dem Rollenspiel aus `01-salam.json` im Browser-Pane, Hell und Dunkel. Commit `feat: roleplays`.

### Task 10: Inhalte Stufe 1

**Files:**
- Create: `content/stufe1/01-salam.json` (erweitern) bis `content/stufe1/10-faham.json`

**Interfaces:**
- Consumes: Format und `validateUnits` aus Task 1.

Einheiten (Reihenfolge, je 15–20 Karten und ein Rollenspiel):
01 Salam & Höflichkeit · 02 Memperkenalkan diri (Vorstellen) · 03 Kata tanya (apa, siapa, di mana, bila, berapa, kenapa, bagaimana) · 04 Nombor 1–100 · 05 Masa & hari (Uhrzeit, Wochentage, hari ini/esok/semalam) · 06 Makan & minum (mamak, kopi, teh tarik, nasi lemak, sedap) · 07 Keluarga · 08 Kerja & asal (Arbeit, Herkunft) · 09 Berbual (Wetter, Wochenende, Hobbys) · 10 Faham (Boleh ulang?, Perlahan sikit, Saya tak faham, Apa maksud…?).

- [ ] **Step 1:** Inhalte schreiben, umgangsnahes höfliches Malaysia-Malaiisch (saya/awak, encik/puan, Hinweise zu lah/tak/nak im Feld `hinweis`). `alt` für gängige Varianten (z. B. `tak` / `tidak`).
- [ ] **Step 2:** Run `npx vitest run src/lib/content` → PASS (keine doppelten IDs, keine Warnwörter).
- [ ] **Step 3:** Eine zweite, frische Prüfung (Subagent) liest alle Dateien gezielt auf indonesische Formen und Fehler gegen; Funde korrigieren. Commit `content: stage 1 units`.

### Task 11: PWA und Veröffentlichung

**Files:**
- Modify: `vite.config.ts` (vite-plugin-pwa), `index.html` (Meta-Tags)
- Create: `public/icons/icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png` (180), `.github/workflows/deploy.yml`

- [ ] **Step 1:** `npm i -D vite-plugin-pwa`. Manifest: `name` „Belajar – Bahasa Melayu“, `short_name` „Belajar“, `display: 'standalone'`, `scope`/`start_url` `/bahasa-app/`, Theme- und Hintergrundfarbe aus den Tokens. Precache der App-Dateien, `registerType: 'autoUpdate'`. In `index.html`: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`, `viewport-fit=cover`.
- [ ] **Step 2:** App-Icon gestalten (schlicht, grüner Hintergrund, Glyphe), PNGs erzeugen.
- [ ] **Step 3:** `gh auth switch -u Carsten-F`, `gh repo create Carsten-F/bahasa-app --public --source . --push`. Repo-Variablen `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` setzen. Workflow: Node 24, `npm ci`, `npm test -- --run`, `npm run build`, `actions/upload-pages-artifact` + `actions/deploy-pages`. Pages-Quelle auf „GitHub Actions“.
- [ ] **Step 4: Prüfen:** Workflow grün, `https://carsten-f.github.io/bahasa-app/` lädt, Lighthouse-PWA-Prüfung im Browser-Pane installierbar, Login → Neuladen → angemeldet. Commit `chore: pwa and pages deploy`.

### Task 12: Stimmen auf den Geräten

- [ ] **Step 1 (Windows, mit Carstens Erlaubnis vorher):** Prüfen, ob Windows eine malaiische Stimme anbietet (Einstellungen → Zeit und Sprache → Sprache → Malaiisch, Sprachausgabe). Falls ja, installieren, den OneCore-Eintrag unter `HKLM\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens` nach `HKLM\SOFTWARE\Microsoft\Speech\Voices\Tokens` spiegeln (Adminrechte, vorher Registry-Export als Sicherung), Chrome neu starten, im Profil-Tab Stimmstatus prüfen.
- [ ] **Step 2:** Klappt das nicht, Ersatzstimme bleibt; Ergebnis im README unter „Bekannte Grenzen“ notieren.
- [ ] **Step 3 (Carsten am iPhone/Android):** App über „Zum Home-Bildschirm“ installieren, eine Lektion machen, Rückmeldung: Stimme da? Mikrofon/Erkennung im Homescreen-Modus? Ergebnis in README notieren.
