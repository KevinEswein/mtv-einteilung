/**
 * Legt einen neuen Verein an — ohne Login. Trainer- und Member-Login werden danach separat per
 * admin:create-trainer / admin:create-member angelegt (SPEC.md-Registrierungsablauf: 3 Befehle).
 * Nutzung: pnpm --filter @mtv-einteilung/backend run admin:create-club --name <Vereinsname>
 */
import 'dotenv/config'
import { parseArgs } from 'node:util'
import { createDb } from '../db/client.js'
import { env } from '../env.js'
import { clubs } from '../db/schema.js'

async function main() {
  const { values } = parseArgs({
    options: {
      name: { type: 'string' },
    },
  })

  if (!values.name) {
    console.error('Usage: --name <Vereinsname>')
    process.exit(1)
  }

  const { db, pool } = createDb(env.DATABASE_URL)
  try {
    const [club] = await db.insert(clubs).values({ name: values.name }).returning()
    console.log(`Verein angelegt: ${club.id} (${club.name})`)
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
