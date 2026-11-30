import { Router } from 'express'
import { and, eq } from 'drizzle-orm'
import type { Db } from '../db/client.js'
import { members } from '../db/schema.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireRole } from '../middleware/requireRole.js'
import type { Member } from '@mtv-einteilung/shared-types'
import type { CreateMemberRequest, UpdateMemberRequest } from '@mtv-einteilung/shared-types/dto'

function toMember(row: typeof members.$inferSelect): Member {
  return { id: row.id, name: row.name, archived: row.archived }
}

export function createMembersRouter(db: Db): Router {
  const router = Router()

  router.get('/', requireAuth, async (req, res) => {
    const rows = await db
      .select()
      .from(members)
      .where(eq(members.clubId, req.clubId as string))
      .orderBy(members.createdAt)
    res.json(rows.map(toMember))
  })

  router.post('/', requireAuth, requireRole('trainer'), async (req, res) => {
    const { name } = (req.body ?? {}) as CreateMemberRequest
    const trimmed = typeof name === 'string' ? name.trim() : ''
    if (!trimmed) {
      res.status(400).json({ error: 'invalid_request', message: 'Name darf nicht leer sein.' })
      return
    }

    const [row] = await db
      .insert(members)
      .values({ clubId: req.clubId as string, name: trimmed })
      .returning()
    res.status(201).json(toMember(row))
  })

  router.patch('/:id', requireAuth, requireRole('trainer'), async (req, res) => {
    const { name, archived } = (req.body ?? {}) as UpdateMemberRequest
    const update: Partial<typeof members.$inferInsert> = {}

    if (name !== undefined) {
      const trimmed = typeof name === 'string' ? name.trim() : ''
      if (!trimmed) {
        res.status(400).json({ error: 'invalid_request', message: 'Name darf nicht leer sein.' })
        return
      }
      update.name = trimmed
    }
    if (archived !== undefined) {
      update.archived = archived
    }

    if (Object.keys(update).length === 0) {
      res.status(400).json({ error: 'invalid_request', message: 'Keine Änderungen übergeben.' })
      return
    }

    const [row] = await db
      .update(members)
      .set(update)
      .where(and(eq(members.id, String(req.params.id)), eq(members.clubId, req.clubId as string)))
      .returning()

    if (!row) {
      res.status(404).json({ error: 'not_found' })
      return
    }
    res.json(toMember(row))
  })

  return router
}
