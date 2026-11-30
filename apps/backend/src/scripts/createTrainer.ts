/**
 * Legt den Trainer-Login für einen bestehenden Verein an (Verein muss zuvor per
 * admin:create-club angelegt worden sein).
 * Nutzung: pnpm --filter @mtv-einteilung/backend run admin:create-trainer \
 *   --club-name <Vereinsname> --username <Trainer-Loginname> --password <Trainer-Passwort>
 */
import 'dotenv/config'
import { provisionLogin } from './lib/provisionLogin.js'

provisionLogin('trainer', 'Trainer').catch((error) => {
  console.error(error)
  process.exit(1)
})
