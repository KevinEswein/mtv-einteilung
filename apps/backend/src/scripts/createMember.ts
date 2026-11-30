/**
 * Legt den gemeinsamen Member-Login für einen bestehenden Verein an (Verein muss zuvor per
 * admin:create-club angelegt worden sein). Es gibt pro Verein genau einen Member-Login, den sich
 * alle Mitglieder teilen — kein Login pro einzelner Person.
 * Nutzung: pnpm --filter @mtv-einteilung/backend run admin:create-member \
 *   --club-name <Vereinsname> --username <Mitglieder-Loginname> --password <Mitglieder-Passwort>
 */
import 'dotenv/config'
import { provisionLogin } from './lib/provisionLogin.js'

provisionLogin('member', 'Mitglieder').catch((error) => {
  console.error(error)
  process.exit(1)
})
