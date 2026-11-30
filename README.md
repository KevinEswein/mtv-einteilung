# Badminton-Einteilung

Eine App, die beim Vereinstraining Doppel- und Einzel-Spiele einteilt: Trainer wählen die
anwesenden Spieler, legen eine Stärken-Reihenfolge fest, und die App teilt jede Runde fair auf die
Felder auf (ausgeglichene Teamstärke, wechselnde Partner/Gegner).

Das Projekt wird gerade von einer reinen Browser-App (lokal, kein Login) zu einer Mehr-Vereins-App
mit eigenem Backend und Login umgebaut. Login/Rollen (Trainer/Member) sowie Mitgliederliste und
Trainingstage liegen inzwischen in der Datenbank, nicht mehr nur im Browser. Nur der JSON-Import
(Export funktioniert bereits) folgt noch in einer späteren Phase. Details und Hintergrund stehen in
`SPEC.md` (ursprüngliche Spezifikation) und `CLAUDE.md` (Architektur- und Statusübersicht).

## Voraussetzungen

- Node.js (getestet mit v24; v20+ sollte funktionieren)
- [pnpm](https://pnpm.io/) — Version ist über `packageManager` im Root-`package.json` gepinnt,
  `corepack enable` reicht meist aus, um die passende Version automatisch zu bekommen
- Für das Backend zusätzlich: [Docker](https://www.docker.com/) (für eine lokale
  PostgreSQL-Datenbank per `docker-compose`)

## Projektstruktur

Dies ist ein pnpm-Workspace-Monorepo:

```
apps/frontend/        die Vue-App (das, was man im Training tatsächlich benutzt)
apps/backend/         Express/PostgreSQL-Backend für Login & Mehr-Vereins-Betrieb (im Aufbau)
packages/shared-types/ gemeinsames Datenmodell für Frontend und Backend
```

## Schnellstart

Seit dem Login-Umbau braucht die App **immer** ein laufendes Backend + Datenbank — Login,
Mitgliederliste und Trainingstage werden darüber gespeichert. Ohne Backend bleibt man dauerhaft auf
dem Login-Bildschirm hängen.

```bash
pnpm install
cp .env.example apps/backend/.env
pnpm db:up        # startet lokale PostgreSQL per Docker
pnpm db:migrate
pnpm dev          # startet Backend + Frontend zusammen
```

Danach im Frontend (üblicherweise http://localhost:5173) mit einem per CLI angelegten Zugang
einloggen — siehe "Registrierung (Verein, Trainer, Member)" unten, falls noch kein Zugang existiert.

Zum Bauen für den produktiven Einsatz (einfach die `apps/frontend/dist/`-Dateien per Datei-Öffnen
oder einem simplen Webserver bereitstellen):

```bash
pnpm --filter @mtv-einteilung/frontend build
```

## Backend einzeln starten

1. Umgebungsvariablen anlegen (einmalig, falls noch nicht geschehen):
   ```bash
   cp .env.example apps/backend/.env
   ```
2. Lokale PostgreSQL-Datenbank starten:
   ```bash
   pnpm db:up
   ```
3. Datenbank-Schema anlegen/aktualisieren:
   ```bash
   pnpm db:migrate
   ```
4. Backend starten:
   ```bash
   pnpm dev:backend
   ```
   Läuft dann auf http://localhost:3000. Login/Logout/Session (`/api/auth/*`), Mitglieder
   (`/api/members`) und Trainingstage (`/api/training-days`) funktionieren bereits; nur der
   JSON-Import (`/api/import`) kommt erst in einer späteren Phase (siehe `CLAUDE.md`, Abschnitt
   "Project status").

Frontend und Backend zusammen starten: `pnpm dev` (beides parallel).

## Registrierung (Verein, Trainer, Member)

Es gibt bewusst keine Selbstregistrierung und keine E-Mail-Bestätigung — Login erfolgt per Name +
Passwort. Pro Verein gibt es genau zwei Logins: einen Trainer-Login (volle Rechte) und einen
gemeinsamen Member-Login (kann die Einteilung nur einsehen, aber nichts ändern). Die Registrierung
läuft in **3 getrennten Befehlen** (Backend muss laufen bzw. nur die Datenbank erreichbar sein):

**1. Verein anlegen:**
```bash
pnpm --filter @mtv-einteilung/backend run admin:create-club \
  --name <Vereinsname>
```

**2. Trainer-Login für diesen Verein anlegen:**
```bash
pnpm --filter @mtv-einteilung/backend run admin:create-trainer \
  --club-name <Vereinsname> --username <Trainer-Loginname> --password <Trainer-Passwort>
```

**3. Member-Login für diesen Verein anlegen** (ein gemeinsamer Login für alle Mitglieder):
```bash
pnpm --filter @mtv-einteilung/backend run admin:create-member \
  --club-name <Vereinsname> --username <Member-Loginname> --password <Member-Passwort>
```

`<Vereinsname>` muss in Schritt 2 und 3 exakt dem in Schritt 1 angelegten Namen entsprechen — er
ist pro Verein eindeutig (ein zweiter Verein mit demselben Namen wird abgelehnt). `<...-Loginname>`
sind frei wählbare Login-Namen (keine E-Mail-Adresse nötig), z. B.:

```bash
pnpm --filter @mtv-einteilung/backend run admin:create-club --name "SV Beispiel"
pnpm --filter @mtv-einteilung/backend run admin:create-trainer --club-name "SV Beispiel" --username trainer --password geheim123
pnpm --filter @mtv-einteilung/backend run admin:create-member --club-name "SV Beispiel" --username mitglieder --password geheim456
```

Ein zweiter Versuch, für denselben Verein nochmal dieselbe Rolle (Trainer oder Member) anzulegen,
wird mit einer verständlichen Fehlermeldung abgelehnt.

Danach mit diesen Zugangsdaten im Frontend einloggen. Ein zweiter Versuch, für denselben Verein
nochmal dieselbe Rolle anzulegen, wird mit einer verständlichen Fehlermeldung abgelehnt.

## Daten einsehen

Um die Rohdaten direkt in der Datenbank zu prüfen (registrierte Vereine, Trainer- und
Member-Logins, Mitglieder, Trainingstage), startet [Drizzle Studio](https://orm.drizzle.team/drizzle-studio/overview)
— eine Web-Oberfläche zum Durchblättern aller Tabellen, braucht keine zusätzliche Installation:

```bash
pnpm --filter @mtv-einteilung/backend run db:studio
```

Öffnet eine lokale Oberfläche im Browser mit allen Tabellen (`clubs`, `users` inkl. `role`-Spalte,
`members`, `training_days`, `rounds`, `double_courts`). Braucht eine erreichbare, migrierte
Postgres (siehe "Backend einzeln starten" oben).

## Tests

```bash
pnpm test                                        # alles (Frontend + Backend)
pnpm --filter @mtv-einteilung/frontend test      # nur Frontend
pnpm --filter @mtv-einteilung/backend test       # nur Backend, braucht eine laufende, migrierte Postgres
```

## Build (alles)

```bash
pnpm build
```

## Weiterführende Doku

- `SPEC.md` — die ursprüngliche Spezifikation (Datenmodell, Einteilungs-Algorithmus, Ablauf)
- `CLAUDE.md` — aktueller Projektstatus, Architekturentscheidungen, Befehlsübersicht
