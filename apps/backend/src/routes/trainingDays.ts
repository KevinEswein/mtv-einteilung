import { Router, type Request } from 'express'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import type { Db } from '../db/client.js'
import { trainingDays, rounds, doubleCourts } from '../db/schema.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { requireRole } from '../middleware/requireRole.js'
import type { DoubleCourt, Round, TrainingDay, TrainingDayStatus } from '@mtv-einteilung/shared-types'
import type {
  ConfirmRoundRequest,
  SetFieldCountRequest,
  SetStrengthOrderRequest,
  StartTrainingDayRequest,
} from '@mtv-einteilung/shared-types/dto'

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'
}

async function loadTrainingDay(db: Db, id: string): Promise<TrainingDay | null> {
  const [day] = await db.select().from(trainingDays).where(eq(trainingDays.id, id)).limit(1)
  if (!day) return null

  const roundRows = await db
    .select()
    .from(rounds)
    .where(eq(rounds.trainingDayId, id))
    .orderBy(rounds.sequence)

  const roundIds = roundRows.map((row) => row.id)
  const courtRows = roundIds.length
    ? await db
        .select()
        .from(doubleCourts)
        .where(inArray(doubleCourts.roundId, roundIds))
        .orderBy(doubleCourts.fieldNumber)
    : []

  const courtsByRound = new Map<string, DoubleCourt[]>()
  for (const court of courtRows) {
    const list = courtsByRound.get(court.roundId) ?? []
    list.push({
      fieldNumber: court.fieldNumber,
      teamA: [court.teamAPlayer1, court.teamAPlayer2],
      teamB: [court.teamBPlayer1, court.teamBPlayer2],
    })
    courtsByRound.set(court.roundId, list)
  }

  const roundsOut: Round[] = roundRows.map((row) => ({
    id: row.id,
    courts: courtsByRound.get(row.id) ?? [],
    singles:
      row.singlesFieldNumber != null && row.singlesPlayerA && row.singlesPlayerB
        ? { fieldNumber: row.singlesFieldNumber, playerA: row.singlesPlayerA, playerB: row.singlesPlayerB }
        : undefined,
    pausedPlayerIds: row.pausedPlayerIds as string[],
  }))

  return {
    id: day.id,
    date: day.date,
    fieldCount: day.fieldCount,
    status: day.status as TrainingDayStatus,
    strengthOrder: day.strengthOrder as string[],
    rounds: roundsOut,
  }
}

export function createTrainingDaysRouter(db: Db): Router {
  const router = Router()

  async function findOwnedRunningDay(req: Request) {
    const [day] = await db
      .select()
      .from(trainingDays)
      .where(
        and(
          eq(trainingDays.id, String(req.params.id)),
          eq(trainingDays.clubId, req.clubId as string),
          eq(trainingDays.status, 'running'),
        ),
      )
      .limit(1)
    return day ?? null
  }

  router.get('/current', requireAuth, async (req, res) => {
    const [day] = await db
      .select()
      .from(trainingDays)
      .where(and(eq(trainingDays.clubId, req.clubId as string), eq(trainingDays.status, 'running')))
      .limit(1)
    res.json(day ? await loadTrainingDay(db, day.id) : null)
  })

  router.get('/', requireAuth, async (req, res) => {
    const rows = await db
      .select()
      .from(trainingDays)
      .where(and(eq(trainingDays.clubId, req.clubId as string), eq(trainingDays.status, 'finished')))
      .orderBy(desc(trainingDays.finishedAt))
    const out = await Promise.all(rows.map((row) => loadTrainingDay(db, row.id)))
    res.json(out.filter((entry): entry is TrainingDay => entry !== null))
  })

  router.post('/', requireAuth, requireRole('trainer'), async (req, res) => {
    const { date, fieldCount } = (req.body ?? {}) as StartTrainingDayRequest
    if (typeof date !== 'string' || !date || !Number.isInteger(fieldCount) || fieldCount < 1) {
      res.status(400).json({ error: 'invalid_request' })
      return
    }

    try {
      const [row] = await db
        .insert(trainingDays)
        .values({
          clubId: req.clubId as string,
          date,
          fieldCount,
          status: 'running',
          strengthOrder: [],
        })
        .returning()
      res.status(201).json(await loadTrainingDay(db, row.id))
    } catch (error) {
      if (isUniqueViolation(error)) {
        res.status(409).json({
          error: 'day_already_running',
          message: 'Es läuft bereits ein Trainingstag. Bitte zuerst beenden.',
        })
        return
      }
      throw error
    }
  })

  router.patch('/:id/field-count', requireAuth, requireRole('trainer'), async (req, res) => {
    const { fieldCount } = (req.body ?? {}) as SetFieldCountRequest
    if (!Number.isInteger(fieldCount) || fieldCount < 1) {
      res.status(400).json({ error: 'invalid_request' })
      return
    }
    const day = await findOwnedRunningDay(req)
    if (!day) {
      res.status(404).json({ error: 'not_found' })
      return
    }
    await db.update(trainingDays).set({ fieldCount }).where(eq(trainingDays.id, day.id))
    res.json(await loadTrainingDay(db, day.id))
  })

  router.put('/:id/strength-order', requireAuth, requireRole('trainer'), async (req, res) => {
    const { strengthOrder } = (req.body ?? {}) as SetStrengthOrderRequest
    if (!Array.isArray(strengthOrder) || !strengthOrder.every((id) => typeof id === 'string')) {
      res.status(400).json({ error: 'invalid_request' })
      return
    }
    const day = await findOwnedRunningDay(req)
    if (!day) {
      res.status(404).json({ error: 'not_found' })
      return
    }
    await db.update(trainingDays).set({ strengthOrder }).where(eq(trainingDays.id, day.id))
    res.json(await loadTrainingDay(db, day.id))
  })

  router.post('/:id/rounds', requireAuth, requireRole('trainer'), async (req, res) => {
    const { courts, singles, pausedPlayerIds } = (req.body ?? {}) as ConfirmRoundRequest
    if (!Array.isArray(courts) || !Array.isArray(pausedPlayerIds)) {
      res.status(400).json({ error: 'invalid_request' })
      return
    }
    const day = await findOwnedRunningDay(req)
    if (!day) {
      res.status(404).json({ error: 'not_found' })
      return
    }

    await db.transaction(async (tx) => {
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(rounds)
        .where(eq(rounds.trainingDayId, day.id))

      const [round] = await tx
        .insert(rounds)
        .values({
          trainingDayId: day.id,
          sequence: count + 1,
          pausedPlayerIds,
          singlesFieldNumber: singles?.fieldNumber ?? null,
          singlesPlayerA: singles?.playerA ?? null,
          singlesPlayerB: singles?.playerB ?? null,
        })
        .returning()

      if (courts.length > 0) {
        await tx.insert(doubleCourts).values(
          courts.map((court) => ({
            roundId: round.id,
            fieldNumber: court.fieldNumber,
            teamAPlayer1: court.teamA[0],
            teamAPlayer2: court.teamA[1],
            teamBPlayer1: court.teamB[0],
            teamBPlayer2: court.teamB[1],
          })),
        )
      }
    })

    res.status(201).json(await loadTrainingDay(db, day.id))
  })

  router.delete('/:id/rounds/last', requireAuth, requireRole('trainer'), async (req, res) => {
    const day = await findOwnedRunningDay(req)
    if (!day) {
      res.status(404).json({ error: 'not_found' })
      return
    }
    const [lastRound] = await db
      .select()
      .from(rounds)
      .where(eq(rounds.trainingDayId, day.id))
      .orderBy(desc(rounds.sequence))
      .limit(1)
    if (!lastRound) {
      res.status(404).json({ error: 'no_rounds' })
      return
    }
    await db.delete(rounds).where(eq(rounds.id, lastRound.id))
    res.json(await loadTrainingDay(db, day.id))
  })

  router.post('/:id/finish', requireAuth, requireRole('trainer'), async (req, res) => {
    const day = await findOwnedRunningDay(req)
    if (!day) {
      res.status(404).json({ error: 'not_found' })
      return
    }
    await db
      .update(trainingDays)
      .set({ status: 'finished', finishedAt: new Date() })
      .where(eq(trainingDays.id, day.id))
    res.json(await loadTrainingDay(db, day.id))
  })

  return router
}
