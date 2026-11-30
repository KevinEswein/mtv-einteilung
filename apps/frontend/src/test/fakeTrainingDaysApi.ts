/**
 * In-memory Ersatz für src/api/trainingDays.ts in Tests (per `vi.mock('@/api/trainingDays', () =>
 * import('@/test/fakeTrainingDaysApi'))`) — spiegelt die Backend-Verträge (409 bei zweitem
 * laufenden Tag, 404 bei unbekannter/fremder Id), ohne einen echten Server zu brauchen.
 */
import type { Round, TrainingDay } from '@mtv-einteilung/shared-types'
import { ApiError } from '@/api/client'

let current: TrainingDay | null = null
let finished: TrainingDay[] = []

export function resetFakeTrainingDaysApi() {
  current = null
  finished = []
}

function requireCurrent(id: string): TrainingDay {
  if (!current || current.id !== id) {
    throw new ApiError(404, { error: 'not_found' })
  }
  return current
}

export async function fetchCurrentTrainingDay(): Promise<TrainingDay | null> {
  return current ? { ...current } : null
}

export async function fetchFinishedTrainingDays(): Promise<TrainingDay[]> {
  return finished.map((day) => ({ ...day }))
}

export async function startTrainingDay(date: string, fieldCount: number): Promise<TrainingDay> {
  if (current && current.status === 'running') {
    throw new ApiError(409, { error: 'day_already_running' })
  }
  current = {
    id: crypto.randomUUID(),
    date,
    fieldCount,
    status: 'running',
    strengthOrder: [],
    rounds: [],
  }
  return { ...current }
}

export async function setFieldCount(id: string, fieldCount: number): Promise<TrainingDay> {
  requireCurrent(id)
  current = { ...current!, fieldCount }
  return { ...current }
}

export async function setStrengthOrder(id: string, strengthOrder: string[]): Promise<TrainingDay> {
  requireCurrent(id)
  current = { ...current!, strengthOrder: [...strengthOrder] }
  return { ...current }
}

export async function confirmRound(id: string, round: Omit<Round, 'id'>): Promise<TrainingDay> {
  requireCurrent(id)
  const confirmed: Round = { ...round, id: crypto.randomUUID() }
  current = { ...current!, rounds: [...current!.rounds, confirmed] }
  return { ...current }
}

export async function undoLastRound(id: string): Promise<TrainingDay> {
  requireCurrent(id)
  current = { ...current!, rounds: current!.rounds.slice(0, -1) }
  return { ...current }
}

export async function finishTrainingDay(id: string): Promise<TrainingDay> {
  requireCurrent(id)
  const done: TrainingDay = { ...current!, status: 'finished' }
  finished = [done, ...finished]
  current = null
  return { ...done }
}
