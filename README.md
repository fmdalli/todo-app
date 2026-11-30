# Aufgaben – To-Do- und Erinnerungs-App

Eine moderne Aufgaben-App für **iPhone, Android und Web** aus einer Codebasis
(Expo / React Native). Sie funktioniert komplett offline und gleicht sich
optional über **Supabase** zwischen Geräten ab.

## Funktionen

- **Heute, Alle, Listen**: drei Tabs, Überfällig-Bereich oben in „Heute“, Fortschrittsbalken
- **Schnelleingabe**: „Zahnarzt morgen 10 Uhr !hoch #Privat“ erkennt Datum, Uhrzeit,
  Priorität, Liste und Wiederholung automatisch
  - Datum: `heute`, `morgen`, `übermorgen`, `Freitag`, `nächsten Montag`, `nächste Woche`,
    `in 3 Tagen`, `in 2 Wochen`, `5.12.`, `24.12.2027`
  - Uhrzeit: `10 Uhr`, `um 9`, `14:30`, `9.15 Uhr`
  - Priorität: `!hoch` / `!h` / `!1`, `!mittel` / `!m` / `!2`, `!niedrig` / `!n` / `!3`, `!!!`
  - Liste: `#Arbeit` (neue Listen werden automatisch angelegt)
  - Wiederholung: `täglich`, `werktags`, `jede Woche`, `jeden Mittwoch`, `monatlich`, `jährlich`
- **Wischgesten**: nach rechts = erledigt, nach links = „Morgen“ oder „Löschen“
  (für Screenreader auch als Aktionen verfügbar)
- **Rückgängig** nach Abhaken, Verschieben und Löschen
- **Wiederkehrende Aufgaben** springen beim Abhaken auf den nächsten Termin
- **Unteraufgaben / Checklisten** und Notizen in den Aufgabendetails
- **Hell- und Dunkelmodus**, Farben mit hohem Kontrast (WCAG AA), große Tippflächen
- **Offline zuerst**: alles wird auf dem Gerät gespeichert, der Abgleich passiert im Hintergrund

## Loslegen

Voraussetzung: [Node.js](https://nodejs.org) 22 oder neuer.

```bash
npm install
npm start          # startet den Entwicklungsserver
```

- **Handy**: App „Expo Go“ aus dem App Store bzw. Play Store installieren und den
  QR-Code im Terminal scannen.
- **Web**: im Terminal `w` drücken oder `npm run web` ausführen.

## Cloud-Sync mit Supabase einrichten (optional)

Ohne diesen Schritt speichert die App nur lokal auf dem jeweiligen Gerät.

1. Kostenloses Konto und neues Projekt auf [supabase.com](https://supabase.com) anlegen.
2. Im Projekt den **SQL Editor** öffnen, den Inhalt von
   `supabase/migrations/20261130000000_init.sql` einfügen und ausführen.
3. Unter **Project Settings → API** die Project URL und den Publishable Key kopieren.
4. `.env.example` nach `.env.local` kopieren und die beiden Werte eintragen.
5. `npm start` neu starten, in der App oben rechts auf das Profil-Symbol tippen und
   ein Konto anlegen. Bereits vorhandene Aufgaben werden in das Konto übernommen.

Tipp: Unter **Authentication → Providers → Email** kann „Confirm email“ für den Anfang
ausgeschaltet werden, dann ist man nach der Registrierung sofort angemeldet.

### Datenmodell

- `lists`, `tasks` (Unteraufgaben als JSON-Spalte) und `list_members`
- Jede Zeile gehört einem Nutzer (`owner_id`). **Row Level Security** sorgt dafür,
  dass jeder nur seine eigenen Daten sieht.
- Über `list_members` können Listen später mit anderen geteilt werden
  (Rollen `editor` und `viewer`). Die Regeln dafür sind schon aktiv, die Oberfläche
  zum Teilen folgt.
- Löschen ist ein „weiches“ Löschen (`deleted_at`), damit es zwischen Geräten
  synchronisiert und rückgängig gemacht werden kann.
- Konflikte: die zuletzt geänderte Version gewinnt (`updated_at`).
  `server_updated_at` setzt die Datenbank und dient als Merker für den Abgleich.

## Entwicklung

```bash
npm test           # Unit-Tests (Schnelleingabe, Datumslogik, Gruppierung)
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build:web  # Web-Version nach dist/ exportieren
```

### Projektstruktur

```
src/
  app/            Screens (Expo Router): Tabs, Neue Aufgabe, Details, Liste, Konto
  components/     Wiederverwendbare Bausteine (Aufgabenzeile, Buttons, Pills, Toast)
  lib/            Reine Logik ohne UI: Schnelleingabe, Datum, Gruppierung, Typen
  store/          Lokaler Speicher, Aktionen, Rückgängig und Abgleich
  sync/           Supabase-Client, Anmeldung, Umwandlung in Datenbankzeilen
  theme/          Farben, Abstände, Schriftgrößen (hell und dunkel)
supabase/         Datenbankschema mit Zugriffsregeln
tests/            Unit-Tests (node --test)
```

## Als Nächstes geplant

- Push-Erinnerungen zur Fälligkeit (expo-notifications)
- Web-Version veröffentlichen und App dauerhaft auf dem Handy installieren
- Listen mit anderen teilen
