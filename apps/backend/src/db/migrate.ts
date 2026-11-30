import 'dotenv/config'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { createDb } from './client.js'
import { env } from '../env.js'

async function main() {
  const { db, pool } = createDb(env.DATABASE_URL)
  await migrate(db, { migrationsFolder: './drizzle/migrations' })
  await pool.end()
  console.log('Migrations applied.')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
