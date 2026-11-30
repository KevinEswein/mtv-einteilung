import 'dotenv/config'
import { createApp } from './app.js'
import { createDb } from './db/client.js'
import { env } from './env.js'

const { db, pool } = createDb(env.DATABASE_URL)
const app = createApp(db, pool)

app.listen(env.PORT, () => {
  console.log(`backend listening on :${env.PORT}`)
})
