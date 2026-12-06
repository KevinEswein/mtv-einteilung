import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import type pg from 'pg'
import { createApp } from '../src/app.js'
import { clubs, users } from '../src/db/schema.js'
import { hashPassword } from '../src/auth/password.js'
import type { Db } from '../src/db/client.js'
import { createTestDb, truncateAll } from './setup.js'

describe('/api/auth', () => {
  let db: Db
  let pool: pg.Pool

  beforeAll(async () => {
    ;({ db, pool } = await createTestDb())
  })

  afterEach(async () => {
    await truncateAll(pool)
  })

  afterAll(async () => {
    await pool.end()
  })

  async function seedTrainer() {
    const [club] = await db.insert(clubs).values({ name: 'SV Testverein' }).returning()
    const passwordHash = await hashPassword('geheim123')
    const [user] = await db
      .insert(users)
      .values({ clubId: club.id, username: 'trainer1', passwordHash, role: 'trainer' })
      .returning()
    return { club, user }
  }

  async function seedMember(clubId: string) {
    const passwordHash = await hashPassword('memberpw')
    const [user] = await db
      .insert(users)
      .values({ clubId, username: 'member1', passwordHash, role: 'member' })
      .returning()
    return user
  }

  it('rejects login with wrong password', async () => {
    await seedTrainer()
    const app = createApp(db, pool)
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'trainer1', password: 'falsch' })
    expect(res.status).toBe(401)
  })

  it('rejects login for unknown username', async () => {
    const app = createApp(db, pool)
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'nobody', password: 'geheim123' })
    expect(res.status).toBe(401)
  })

  it('logs in a trainer and returns role + club name', async () => {
    await seedTrainer()
    const app = createApp(db, pool)
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'trainer1', password: 'geheim123' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      username: 'trainer1',
      role: 'trainer',
      clubName: 'SV Testverein',
    })
    expect(res.headers['set-cookie']?.[0]).toMatch(/santulan\.sid=/)
  })

  it('logs in a member account with the correct role', async () => {
    const { club } = await seedTrainer()
    await seedMember(club.id)
    const app = createApp(db, pool)
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'member1', password: 'memberpw' })
    expect(res.status).toBe(200)
    expect(res.body.role).toBe('member')
  })

  it('rejects a second login with the same role for the same club', async () => {
    const { club } = await seedTrainer()
    await seedMember(club.id)
    await expect(
      db.insert(users).values({
        clubId: club.id,
        username: 'other-trainer',
        passwordHash: await hashPassword('irrelevant'),
        role: 'trainer',
      }),
    ).rejects.toThrow()
  })

  it('rejects a second club with the same name', async () => {
    await db.insert(clubs).values({ name: 'SV Testverein' })
    await expect(db.insert(clubs).values({ name: 'SV Testverein' })).rejects.toThrow()
  })

  it('GET /me returns 401 without a session', async () => {
    const app = createApp(db, pool)
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('session survives across requests and GET /me reflects it', async () => {
    await seedTrainer()
    const app = createApp(db, pool)
    const agent = request.agent(app)
    await agent.post('/api/auth/login').send({ username: 'trainer1', password: 'geheim123' })

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(200)
    expect(me.body).toMatchObject({ username: 'trainer1', role: 'trainer' })
  })

  it('logout clears the session so GET /me is 401 again', async () => {
    await seedTrainer()
    const app = createApp(db, pool)
    const agent = request.agent(app)
    await agent.post('/api/auth/login').send({ username: 'trainer1', password: 'geheim123' })

    const logoutRes = await agent.post('/api/auth/logout')
    expect(logoutRes.status).toBe(204)

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(401)
  })
})
