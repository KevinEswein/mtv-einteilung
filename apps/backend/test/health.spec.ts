import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import type pg from 'pg'
import { createApp } from '../src/app.js'
import type { Db } from '../src/db/client.js'
import { createTestDb } from './setup.js'

describe('GET /api/health', () => {
  let db: Db
  let pool: pg.Pool

  beforeAll(async () => {
    ;({ db, pool } = await createTestDb())
  })

  afterAll(async () => {
    await pool?.end()
  })

  it('returns ok', async () => {
    const app = createApp(db, pool)
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })
})
