import { Router } from 'express'
import { eq } from 'drizzle-orm'
import type { Db } from '../db/client.js'
import { users, clubs } from '../db/schema.js'
import { verifyPassword } from '../auth/password.js'
import { requireAuth } from '../middleware/requireAuth.js'

function regenerateSession(req: import('express').Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()))
  })
}

function destroySession(req: import('express').Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()))
  })
}

export function createAuthRouter(db: Db): Router {
  const router = Router()

  router.post('/login', async (req, res) => {
    const { username, password } = (req.body ?? {}) as { username?: unknown; password?: unknown }
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'invalid_request' })
      return
    }

    const [row] = await db
      .select({
        userId: users.id,
        username: users.username,
        passwordHash: users.passwordHash,
        role: users.role,
        clubId: users.clubId,
        clubName: clubs.name,
      })
      .from(users)
      .innerJoin(clubs, eq(users.clubId, clubs.id))
      .where(eq(users.username, username))
      .limit(1)

    if (!row || !(await verifyPassword(password, row.passwordHash))) {
      res.status(401).json({ error: 'invalid_credentials' })
      return
    }

    const role = row.role as 'trainer' | 'member'

    await regenerateSession(req)
    req.session.userId = row.userId
    req.session.clubId = row.clubId
    req.session.role = role

    res.json({ id: row.userId, username: row.username, role, clubName: row.clubName })
  })

  router.post('/logout', async (req, res) => {
    await destroySession(req)
    res.clearCookie('santulan.sid')
    res.status(204).end()
  })

  router.get('/me', requireAuth, async (req, res) => {
    const [row] = await db
      .select({ username: users.username, role: users.role, clubName: clubs.name })
      .from(users)
      .innerJoin(clubs, eq(users.clubId, clubs.id))
      .where(eq(users.id, req.userId as string))
      .limit(1)

    if (!row) {
      res.status(401).json({ error: 'not_authenticated' })
      return
    }

    res.json({ id: req.userId, username: row.username, role: row.role, clubName: row.clubName })
  })

  return router
}
