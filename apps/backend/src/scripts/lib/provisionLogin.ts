import { parseArgs } from 'node:util'
import { eq } from 'drizzle-orm'
import { createDb } from '../../db/client.js'
import { env } from '../../env.js'
import { clubs, users } from '../../db/schema.js'
import { hashPassword } from '../../auth/password.js'

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'
}

/**
 * Gemeinsame Logik für admin:create-trainer / admin:create-member: legt für einen bestehenden
 * Verein (per Vereinsname gefunden) genau einen Login der übergebenen Rolle an. Die Rolle ist
 * pro Aufruf fest (nicht per Flag wählbar) — createTrainer.ts/createMember.ts rufen das jeweils
 * mit ihrer eigenen Rolle auf, damit es 3 klar benannte Registrierungs-Befehle gibt statt eines
 * generischen mit --role.
 */
export async function provisionLogin(role: 'trainer' | 'member', roleLabel: string): Promise<void> {
  const { values } = parseArgs({
    options: {
      'club-name': { type: 'string' },
      username: { type: 'string' },
      password: { type: 'string' },
    },
  })

  const clubName = values['club-name']
  if (!clubName || !values.username || !values.password) {
    console.error(
      `Usage: --club-name <Vereinsname> --username <${roleLabel}-Loginname> --password <${roleLabel}-Passwort>`,
    )
    process.exit(1)
  }

  const { db, pool } = createDb(env.DATABASE_URL)
  try {
    const [club] = await db.select().from(clubs).where(eq(clubs.name, clubName)).limit(1)
    if (!club) {
      console.error(`Kein Verein mit dem Namen "${clubName}" gefunden.`)
      process.exit(1)
    }

    const passwordHash = await hashPassword(values.password)
    try {
      const [user] = await db
        .insert(users)
        .values({ clubId: club.id, username: values.username, passwordHash, role })
        .returning()
      console.log(`${roleLabel}-Login angelegt: ${user.id} (${user.username})`)
    } catch (error) {
      if (isUniqueViolation(error)) {
        console.error(
          `Für "${clubName}" gibt es bereits einen ${roleLabel}-Login. ` +
            'Pro Verein ist genau ein Trainer- und ein Member-Login vorgesehen.',
        )
        process.exit(1)
      }
      throw error
    }
  } finally {
    await pool.end()
  }
}
