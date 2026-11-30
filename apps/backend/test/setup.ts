import 'dotenv/config'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { createDb } from '../src/db/client.js'

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  (process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace(/\/[^/]+$/, '/mtv_einteilung_test')
    : 'postgres://mtv:mtv_dev_password@localhost:5432/mtv_einteilung_test')

export async function createTestDb() {
  const { db, pool } = createDb(TEST_DATABASE_URL)
  await migrate(db, { migrationsFolder: './drizzle/migrations' })
  return { db, pool }
}

export async function truncateAll(pool: import('pg').Pool) {
  await pool.query(
    `TRUNCATE TABLE double_courts, rounds, training_days, members, users, clubs RESTART IDENTITY CASCADE`,
  )
}
