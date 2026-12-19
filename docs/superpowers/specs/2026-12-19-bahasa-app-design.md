# Bahasa-Lern-App: Design

Stand: 2026-12-19 · Arbeitsname „Belajar“ (malaiisch für „lernen“), kann sich noch ändern

## 1. Absicht und Warum

Carsten lebt und arbeitet in Malaysia. Er will **Bahasa Melayu (Malaysia, ms-MY)** lernen, um zuerst mit Kollegen, Partnern und Bekannten über allgemeine Themen zu sprechen und sich selbst vorzustellen. Wenn dieser Wortschatz sitzt, will er auch mit Farm-Mitarbeitern und Managern sprechen.

Er will dafür jeden Tag ein paar Minuten investieren, mit kleinen, spürbaren Fortschritten. Die App soll schnell zu starten sein (Icon auf dem Homescreen von Notebook und Handy), sich den Login merken und den Lernstand auf allen Geräten gleich halten.

Die App folgt bewährten Lernprinzipien: verteilte Wiederholung (Spaced Repetition), aktives Abrufen statt Wiedererkennen, mehrere Sinneskanäle pro Wort (Bild, Ton, Schreiben, Sprechen) und Lernen in echten Sätzen und Situationen.

## 2. Ziele

- Tägliche Lektion in **5 bis 10 Minuten**: neue Wörter plus fällige Wiederholungen.
- **Stufe 1 „Alltag“** vollständig mit Inhalt: Begrüßung und Höflichkeit, sich vorstellen, Fragewörter, Zahlen, Zeit und Tage, Essen und Trinken, Smalltalk, Verständnishilfen („Bitte langsamer“, „Noch einmal bitte“).
- **Persönliche Vorstellung:** Carsten trägt seine Angaben ein (Name, Herkunft, Beruf, Familie, Wohnort, seit wann in Malaysia). Die App baut daraus seine eigenen Vorstellungssätze und übt sie mit ihm.
- **Aussprache:** Jedes Wort und jeder Satz wird vorgelesen. Er spricht nach, hört seine Aufnahme direkt neben der Vorlage und bekommt eine Rückmeldung, ob die Spracherkennung ihn verstanden hat.
- **Mehrkanaliges Üben** pro Wort (siehe 6.3).
- **Feste Rollenspiele** pro Thema, zum Beispiel „Sich beim ersten Treffen vorstellen“ oder „Kaffee mit Kollegen“.
- Login per E-Mail-Code, danach dauerhaft angemeldet; Lernstand auf allen Geräten synchron.
- Läuft in **Chrome und Safari**, auf Notebook (Windows/Mac) und Handy (iPhone/Android), installierbar auf dem Homescreen.
- Gestaltung im **Apple-Stil**, auf Welt-Niveau.

## 3. Nicht-Ziele (v1)

- Freies Gespräch mit einer KI. Kommt später.
- Videos und Three.js.
- Inhalte für **Stufe 2 „Farm & Betrieb“**. Die Struktur ist dafür vorbereitet, die Inhalte kommen in einer späteren Runde.
- Bewertung der Aussprache auf Lautebene.
- Offline-Modus mit späterem Abgleich. Die App-Oberfläche wird zwischengespeichert, zum Speichern des Fortschritts braucht v1 eine Internetverbindung.
- Gamification über Serie (Streak) und Tagesziel hinaus: keine Punkte-Shops, Ranglisten oder Abzeichen.
- App-Store-Apps.

## 4. Anti-Ziele (wäre ein Misserfolg, auch wenn es technisch läuft)

- Die tägliche Lektion dauert spürbar länger als 10 Minuten oder fühlt sich wie Pflichtarbeit an.
- Falsches oder indonesisches statt malaysisches Malaiisch, zum Beispiel „kamu“/„uang“/„mobil“ statt „awak“/„wang“/„kereta“.
- Der Login fragt auf einem Gerät immer wieder nach.
- Die Oberfläche wirkt wie eine generische Web-Seite statt wie eine Apple-App.

## 5. Rahmenbedingungen

- **Sprachausgabe: Stimme des Geräts** (Web Speech API `speechSynthesis`), von Carsten so entschieden. Fertige Audiodateien gibt es nicht.
  - iPhone/Mac: Eine malaysische Stimme ist vorhanden oder ladbar.
  - Chrome auf Windows: **Auf dem Windows-Notebook bleibt es bei Chrome, Edge ist ausgeschlossen (Carstens Entscheidung).** Auf seinem Rechner sieht Chrome nur drei SAPI-Stimmen (Deutsch, Englisch), Malaiisch ist nicht dabei. Windows-Sprachpakete installieren meist OneCore-Stimmen, und die zeigt Chrome nicht an. Beim Bau wird es einmal so versucht: die malaiische Windows-Stimme installieren und für Chrome sichtbar machen (Registry-Eintrag, braucht Adminrechte, Carsten vorher fragen). Klappt das nicht, hört er auf dem Notebook die indonesische Ersatzstimme mit Hinweis und übt die Aussprache vor allem auf dem Handy.
  - Fehlt eine ms-MY-Stimme, gilt diese Reihenfolge: `ms-MY` → `ms` → `id-ID`, dann mit sichtbarem Hinweis „Indonesische Stimme, Aussprache weicht leicht ab“. Findet die App keine Stimme, zeigt sie eine kurze Anleitung zum Installieren.
- **Spracherkennung:** Web Speech API `SpeechRecognition` mit `lang = 'ms-MY'`. Chrome unterstützt das, Safari ist ungeprüft. Ohne Erkennung bleibt Aufnehmen und Vergleichen (MediaRecorder).
- **Backend:** Supabase, Projekt unter dem Account **carsten@nusatani.com**. Der Claude-Connector muss vor dem Bau auf diesen Account umgestellt sein. Auf keinen Fall die Gmail-Organisation verwenden.
- **Code:** GitHub-Account **Carsten-F**, öffentliches Repository `bahasa-app`, Hosting über **GitHub Pages** unter **`https://carsten-f.github.io/bahasa-app/`** (Carstens Entscheidung, keine eigene Domain). Deploy über GitHub Actions. Vite-`base`, PWA-`scope`/`start_url` und die Supabase-URL-Einstellungen zeigen auf diesen Pfad. Im Repo liegen keine Geheimnisse; der öffentliche Supabase-Schlüssel ist dafür gedacht, die Daten schützt Row Level Security.
- Lokaler Ordner: `C:\Users\carst\Projekte\bahasa-app`.
- Keine laufenden Kosten (Supabase-Gratisstufe, GitHub Pages).

## 6. Wie es gebaut wird

### 6.1 Gewählte Herangehensweise

| Weg | Kurz | Ergebnis |
|---|---|---|
| A: Fertige KI-Audios (Azure ms-MY) | gleich gute Stimme überall, offline, braucht Azure-Account | verworfen von Carsten |
| **B: Gerätestimme** | kostenlos, kein weiterer Account; Qualität hängt vom Gerät ab, auf Windows eventuell Stimme nachinstallieren | **gewählt** |
| Native iOS-App | beste iPhone-Integration, aber nicht auf dem Notebook | ausgeschieden |
| Web-App ohne Login | einfacher, aber keine Synchronisation zwischen Geräten | ausgeschieden |

Die App ist eine **PWA**: Web-App mit Manifest und Service Worker, installierbar auf dem Homescreen, startet ohne Browserleiste.

### 6.2 Login

- Supabase Auth mit **E-Mail-Einmalcode (6 Ziffern)**, kein Magic Link. Auf dem iPhone würde der Link in Safari aufgehen statt in der Homescreen-App, und die Homescreen-App hat einen eigenen Speicher. Die E-Mail-Vorlage in Supabase muss deshalb `{{ .Token }}` enthalten.
- Die Sitzung bleibt über das Refresh-Token gespeichert, Carsten bleibt also angemeldet, bis er sich abmeldet.
- Registrierung ist offen (der Code legt das Konto an). Jeder sieht nur seine eigenen Daten. *(Meine Entscheidung: So kann später auch ein Partner mitlernen, ohne dass Code geändert werden muss.)*
- **E-Mail-Versand:** Der eingebaute Supabase-Mailer stellt nur an Adressen von Team-Mitgliedern der Organisation zu und schafft nur wenige Mails pro Stunde. Carsten meldet sich deshalb mit **carsten@nusatani.com** an, einer Adresse in der Organisation. Bevor eine zweite Person mitlernt, wird ein externer Mailversand eingerichtet (z. B. Resend über nusatani.com). Das ist nicht Teil von v1. *(Meine Entscheidung.)*

### 6.3 Lernablauf

**Bildschirm „Heute“:** Tagesring als Fortschritt, Serie in Tagen, Start-Knopf. Eine Sitzung besteht aus:
1. den fälligen Wiederholungen (höchstens etwa 20),
2. **5 neuen Karten** aus der aktuellen Einheit (in den Einstellungen änderbar: 3, 5 oder 8),
3. wenn die Einheit fertig ist: ihrem Rollenspiel.

**Eine neue Karte durchläuft:**
1. *Einführen*: Bild (Emoji/Symbol) + malaiisches Wort + deutsche Bedeutung + Beispielsatz. Das Wort wird automatisch einmal vorgelesen, auf Wunsch langsam.
2. *Hören → Bild wählen* (aus 4).
3. *Nachsprechen*: aufnehmen → eigene Aufnahme und Vorlage abspielen → Spracherkennung zeigt, was sie verstanden hat, und bewertet mit ✓, „fast“ oder „nochmal“ (Vergleich normalisierter Texte mit Toleranz).
4. *Schreiben*: hören → tippen. Groß- und Kleinschreibung sowie Satzzeichen sind egal, kleine Tippfehler gelten als „fast“.

**Wiederholungen** mischen diese Übungsarten und das Erkennen in Gegenrichtung (deutsch → malaiisch abrufen). Die Selbstbewertung erfolgt implizit über richtig oder falsch.

**Abstände:** einfaches SM-2-Verfahren je Karte (Leichtigkeit, Intervall, Fälligkeit, Wiederholungen, Fehler). Falsch → am selben Tag noch einmal, Intervall zurück auf 1 Tag.

**Rollenspiel:** Ein fester Dialog. Die App spricht ihre Zeile (mit Text). Carsten antwortet, indem er die passende Antwort aus 2–3 Vorschlägen wählt und sie dann laut spricht. Frei zu sprechen, ohne Vorschläge, kommt erst in einer späteren Version. *(Meine Entscheidung.)*

**Persönliche Vorstellung:** Im Profil trägt Carsten seine Angaben ein. Daraus entstehen eigene Karten, zum Beispiel „Nama saya Carsten.“ oder „Saya berasal dari Jerman.“. Die Gerätestimme kann sie vorlesen, weil sie beliebigen Text spricht. Weil v1 keine KI zum Übersetzen hat, sind nur **Namen, Orte und Zahlen freier Text**. Alles andere (Land, Beruf, Familienstand, Kinder, seit wann in Malaysia) wird aus **Auswahllisten mit fertig geschriebenem Malaiisch** gewählt. So kann kein falsches Malaiisch entstehen. *(Meine Entscheidung.)*

### 6.4 Inhalte

- Die Inhalte liegen als **JSON im Repository** mit festen IDs, eine Datei pro Einheit: `content/stufe1/01-salam.json` usw.
- Eine Karte hat: `id`, `ms`, `de`, `emoji`, `beispiel_ms`, `beispiel_de`, optional `hinweis` (Aussprache, Höflichkeitsform) und `tags`.
- **Stufe 1, etwa 150 bis 200 Karten in etwa 10 Einheiten:** Begrüßung und Höflichkeit · Sich vorstellen · Fragewörter · Zahlen 1–100 · Uhrzeit, Tage, „heute/morgen“ · Essen und Trinken (mamak, kopi, makan) · Familie · Arbeit und Herkunft · Smalltalk (Wetter, Wochenende, Hobbys) · Verständnishilfen.
- Jede Einheit hat ein Rollenspiel.
- Sprachregister: höfliches Alltags-Malaiisch, wie man es unter Kollegen spricht (saya/awak/encik/puan), mit Hinweisen auf gängige Umgangsformen (lah, tak, nak).
- Claude schreibt die Inhalte. **Ein Muttersprachler sollte sie vor intensiver Nutzung gegenlesen**, siehe 7.

### 6.5 Daten in Supabase

- `profiles`: `user_id`, Anzeigename, Angaben für die Vorstellung (JSON), Einstellungen (neue Karten pro Tag, Sprechtempo).
- `card_progress`: `user_id`, `card_id`, `ease`, `interval_days`, `due_on`, `reps`, `lapses`, `updated_at`.
- `daily_log`: `user_id`, `day`, `new_count`, `review_count`, `minutes` (für Serie und Tagesring).
- Row Level Security auf allen Tabellen: Jeder liest und schreibt nur Zeilen mit `user_id = auth.uid()`.

### 6.6 Oberfläche (Apple-Stil)

- Systemschrift (`-apple-system`, SF Pro), große Titel, gruppierte Listen mit Einzug, durchscheinende Leisten mit Unschärfe, federnde Animationen, Dunkelmodus, `prefers-reduced-motion` wird beachtet.
- Untere Tab-Leiste: **Heute · Wörter · Profil**.
- Große Antwortflächen (mindestens 44 pt), einhändig auf dem Handy bedienbar; auf dem Notebook zentriert mit maximaler Breite und Tastaturbedienung (1–4 für Auswahl, Leertaste für Abspielen, Enter für Weiter).
- Beim Bau die Skills `apple-design`, `impeccable` und `emil-design-eng` nutzen.

```
┌───────────────────────────┐
│ Heute            🔥 12    │
│                           │
│        ◯ 60 %             │
│   8 Wiederholungen        │
│   5 neue Wörter           │
│                           │
│   [  Lektion starten  ]   │
│                           │
│ Einheit 3 · Fragewörter   │
│ ▓▓▓▓▓▓░░░░  12/20         │
├───────────────────────────┤
│  Heute   Wörter   Profil  │
└───────────────────────────┘
```

### 6.7 Technik

- Vite + Svelte + TypeScript, ohne weitere UI-Bibliothek. *(Meine Entscheidung: klein, schnell, wenig Code.)*
- `@supabase/supabase-js` für Login und Daten.
- PWA: Manifest, Icons (inklusive `apple-touch-icon`), Service Worker für die App-Dateien.
- Inhalte werden beim Build mitgebündelt.

## 7. Risiken und offene Prüfungen

- **Stimme auf Windows/Chrome:** Beim Test war keine malaiische Stimme da. Ob ein Windows-Sprachpaket eine ms-MY-Stimme liefert, die Chrome nutzt, muss beim Bau geprüft werden. Sonst gilt die indonesische Ersatzstimme oder ein Hinweis.
- **Spracherkennung in Safari / iPhone-Homescreen-App:** Ob `ms-MY` erkannt wird und das Mikrofon im Homescreen-Modus funktioniert, ist ungeprüft. Ersatz: Aufnehmen und Vergleichen ohne Bewertung.
- **Richtigkeit der Inhalte:** Von einer KI geschriebenes Malaiisch kann Fehler oder indonesische Formen enthalten. Empfehlung: einmal von einem malaysischen Kollegen gegenlesen lassen.
- **E-Mail-Versand:** siehe 6.2. Ein zweiter Nutzer braucht einen externen Mailversand.
- **Supabase-Projektplatz:** Vor dem Anlegen prüfen, ob die nusatani-Organisation im Gratis-Tarif einen freien Platz hat (höchstens 2 aktive Gratis-Projekte). Ist sie kostenpflichtig, entstehen monatliche Kosten. Dann Carsten vorher fragen. Projektname: `bahasa-app`.

## 8. Dem Bauenden überlassen

- Genaue Normalisierung und Toleranz beim Vergleich der Sprach- und Tipp-Eingaben.
- Reihenfolge der Übungsarten in Wiederholungen.
- App-Icon und Farbakzent (Vorschlag: tropisches Grün als Akzentfarbe).
- Struktur des Codes und der Tests.
