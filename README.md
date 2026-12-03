# Aufgaben – To-Do- und Erinnerungs-App

Eine moderne Aufgaben-App für **iPhone, Android und Web** aus einer Codebasis
(Expo / React Native). Sie funktioniert komplett offline und gleicht sich
optional über **Supabase** zwischen Geräten ab.

## Funktionen

- **Heute, Demnächst, Alle, Listen**: vier Tabs, Überfällig-Bereich oben in „Heute“, Fortschrittsbalken
- **Demnächst**: die nächsten zwei Wochen Tag für Tag (freie Tage antippen, um etwas einzuplanen)
  oder ein Monatskalender mit Punkten an Tagen mit Aufgaben
- **Erinnerungen**: zur Fälligkeit, 10 Minuten, 1 Stunde oder 1 Tag vorher. Aufgaben ohne Uhrzeit
  erinnern morgens (Uhrzeit in den Einstellungen). In der Mitteilung: **Erledigt**, **In 10 Min.**, **In 1 Std.**
- **Kalender und Uhrzeit zum Antippen** beim Anlegen, in den Details und beim Verschieben
- **Schnelleingabe**: „Zahnarzt morgen 10 Uhr !hoch #Privat“ erkennt Datum, Uhrzeit,
  Priorität, Liste und Wiederholung automatisch
  - Datum: `heute`, `morgen`, `übermorgen`, `Freitag`, `nächsten Montag`, `nächste Woche`,
    `in 3 Tagen`, `in 2 Wochen`, `5.12.`, `24.12.2027`
  - Uhrzeit: `10 Uhr`, `um 9`, `14:30`, `9.15 Uhr`
  - Priorität: `!hoch` / `!h` / `!1`, `!mittel` / `!m` / `!2`, `!niedrig` / `!n` / `!3`, `!!!`
  - Liste: `#Arbeit` (neue Listen werden automatisch angelegt)
  - Wiederholung: `täglich`, `werktags`, `jede Woche`, `jeden Mittwoch`, `jeden Montag und Donnerstag`,
    `alle 2 Wochen`, `jeden 1.`, `am Monatsletzten`, `monatlich`, `jährlich`, `3 Monate nach Erledigung`
- **Flexible Wiederholungen**: alle X Tage/Wochen/Monate/Jahre, bestimmte Wochentage,
  ein Tag im Monat, oder X Zeit nach dem Abhaken (z. B. „Filter wechseln“)
- **Wischgesten**: nach rechts = erledigt, nach links = „Morgen“, „Später …“ (Wochenende,
  nächste Woche, in einem Monat, Datum wählen) oder „Löschen“ (für Screenreader auch als Aktionen)
- **Listen mit Farbe und Symbol**, Reihenfolge per Ziehen oder Pfeiltasten
- **Suche** in Titeln, Notizen, Unteraufgaben und Listennamen (auch erledigte Aufgaben)
- **Erledigt-Archiv**, gruppiert nach Heute, Gestern, Letzte 7 Tage und Monaten
- **Listen teilen** mit anderen Konten per E-Mail, mit den Rechten „bearbeiten“ oder „nur ansehen“
- **Widget „Heute“** für den Startbildschirm (iPhone und Android, nur in der installierten App)
- **Installierbare Web-App**: startet offline, lässt sich auf den Startbildschirm legen und
  nimmt auf Android geteilte Links und Texte als neue Aufgabe an
- **Rückgängig** nach Abhaken, Verschieben und Löschen
- **Unteraufgaben / Checklisten** und Notizen in den Aufgabendetails
- **Hell- und Dunkelmodus**, Farben mit hohem Kontrast (WCAG AA), große Tippflächen
- **Offline zuerst**: alles wird auf dem Gerät gespeichert, der Abgleich passiert im Hintergrund

## Loslegen (Entwicklung)

Voraussetzung: [Node.js](https://nodejs.org) 22 oder neuer.

```bash
npm install
npm start          # startet den Entwicklungsserver
```

- **Handy zum Ausprobieren**: App „Expo Go“ installieren und den QR-Code im Terminal scannen.
  Erinnerungen funktionieren dort, das Widget nicht (dafür braucht es die installierte App, siehe unten).
- **Web**: im Terminal `w` drücken oder `npm run web` ausführen.

## Die App dauerhaft nutzen

### Web-Version (kostenlos, für alle Geräte)

Bei jeder Änderung auf `main` baut GitHub die Web-Version und stellt sie unter
**https://fmdalli.github.io/todo-app/** bereit (Workflow `.github/workflows/web.yml`).

Einmalig nötig: im Repository unter **Settings → Pages** bei „Source“ **GitHub Actions** auswählen.

Auf dem Handy die Seite öffnen und **„Zum Home-Bildschirm“** wählen (iPhone: Teilen-Knopf in Safari,
Android: Menü in Chrome). Dann startet sie wie eine App, auch ohne Internet.
Einschränkung: Browser zeigen Erinnerungen nur, solange die App geöffnet ist.

### Handy-App (zuverlässige Erinnerungen und Widget)

Die richtige App wird mit EAS in der Cloud gebaut, ein Mac oder Android Studio ist nicht nötig.

1. Kostenloses Konto auf [expo.dev](https://expo.dev) anlegen.
2. `npx eas-cli@latest login`, dann `npx eas-cli@latest init` (verknüpft das Projekt).
3. **Android**: `npx eas-cli@latest build -p android --profile preview` erzeugt eine APK-Datei.
   Den Link aus dem Terminal auf dem Handy öffnen und installieren.
4. **iPhone**: braucht ein Apple-Entwicklerkonto (99 € pro Jahr).
   `npx eas-cli@latest build -p ios --profile preview` und das Gerät beim ersten Mal registrieren lassen.

Für Sync in der Handy-App die beiden Supabase-Werte unter **expo.dev → Projekt → Environment variables**
als `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` hinterlegen.

## Cloud-Sync mit Supabase einrichten (optional)

Ohne diesen Schritt speichert die App nur lokal auf dem jeweiligen Gerät.

1. Kostenloses Konto und neues Projekt auf [supabase.com](https://supabase.com) anlegen.
2. Im Projekt den **SQL Editor** öffnen und **nacheinander** ausführen:
   1. `supabase/migrations/20261130000000_init.sql`
   2. `supabase/migrations/20261203000000_reminders_colors_sharing.sql`
3. Unter **Project Settings → API** die Project URL und den Publishable Key kopieren.
4. `.env.example` nach `.env.local` kopieren und die beiden Werte eintragen.
   Für die Web-Version dieselben Werte auf GitHub unter **Settings → Secrets and variables → Actions → Variables**
   anlegen.
5. `npm start` neu starten, in der App oben rechts auf das Profil-Symbol tippen und
   ein Konto anlegen. Bereits vorhandene Aufgaben werden in das Konto übernommen.

Tipp: Unter **Authentication → Providers → Email** kann „Confirm email“ für den Anfang
ausgeschaltet werden, dann ist man nach der Registrierung sofort angemeldet.

### Datenmodell

- `lists` (mit Farbe und Symbol), `tasks` (Unteraufgaben als JSON-Spalte, Erinnerung in Minuten) und `list_members`
- Jede Zeile gehört einem Nutzer (`owner_id`). **Row Level Security** sorgt dafür,
  dass jeder nur seine eigenen und mit ihm geteilten Daten sieht.
- Teilen: `share_list(liste, e-mail, rolle)` lädt ein, `list_people(liste)` zeigt, wer Zugriff hat.
  Rollen `editor` und `viewer`.
- Wiederholungen sind kurze Texte, z. B. `every:2:week`, `after:3:day`, `days:1,4`, `monthday:15`
  (siehe `src/lib/repeat.ts`).
- Löschen ist ein „weiches“ Löschen (`deleted_at`), damit es zwischen Geräten
  synchronisiert und rückgängig gemacht werden kann.
- Konflikte: die zuletzt geänderte Version gewinnt (`updated_at`).
  `server_updated_at` setzt die Datenbank und dient als Merker für den Abgleich.

## Entwicklung

```bash
npm test           # Unit-Tests (Schnelleingabe, Wiederholungen, Erinnerungen, Gruppierung, Suche)
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build:web  # Web-Version nach dist/ exportieren (installierbar, offline-fähig)
```

### Projektstruktur

```
src/
  app/            Screens (Expo Router): Tabs, Neue Aufgabe, Details, Liste, Suche, Archiv, Konto
  components/     Bausteine: Aufgabenzeile, Kalender, Auswahlfelder, Verschieben, Teilen, Listen-Stil
  lib/            Reine Logik ohne UI: Schnelleingabe, Datum, Wiederholungen, Erinnerungen, Gruppierung
  notifications/  Erinnerungen planen (Handy: expo-notifications, Web: Browser-Mitteilungen)
  store/          Lokaler Speicher, Aktionen, Rückgängig und Abgleich
  sync/           Supabase-Client, Anmeldung, Teilen, Umwandlung in Datenbankzeilen
  theme/          Farben, Abstände, Schriftgrößen (hell und dunkel), Listenfarben
  widgets/        Startbildschirm-Widget „Heute“ (iOS: SwiftUI, Android: Jetpack Compose)
public/           Web-App-Manifest, Service Worker, Icons
scripts/pwa.mjs   Macht den Web-Export installierbar und offline-fähig
supabase/         Datenbankschema mit Zugriffsregeln
tests/            Unit-Tests (node --test)
```
