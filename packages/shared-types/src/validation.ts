import { z } from 'zod'

const memberSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  archived: z.boolean(),
})

const doubleCourtSchema = z.object({
  fieldNumber: z.number().int().positive(),
  teamA: z.tuple([z.string().min(1), z.string().min(1)]),
  teamB: z.tuple([z.string().min(1), z.string().min(1)]),
})

const singlesMatchSchema = z.object({
  fieldNumber: z.number().int().positive(),
  playerA: z.string().min(1),
  playerB: z.string().min(1),
})

const roundSchema = z.object({
  id: z.string().min(1),
  courts: z.array(doubleCourtSchema),
  singles: singlesMatchSchema.optional(),
  pausedPlayerIds: z.array(z.string().min(1)),
})

const trainingDaySchema = z.object({
  id: z.string().min(1),
  date: z.string().min(1),
  fieldCount: z.number().int().positive(),
  status: z.enum(['running', 'finished']),
  strengthOrder: z.array(z.string().min(1)),
  rounds: z.array(roundSchema),
})

/**
 * Validiert nur die Form des Imports (Typen, Pflichtfelder). Referenzielle Integrität
 * (jede referenzierte Member-ID muss in `members` existieren, `currentTrainingDay.status`
 * muss `'running'` sein) wird separat im Backend geprüft, siehe Plan Abschnitt 4 ("Import").
 */
export const appDataSchema = z.object({
  members: z.array(memberSchema),
  currentTrainingDay: trainingDaySchema.nullable(),
  finishedTrainingDays: z.array(trainingDaySchema),
})

export type AppDataInput = z.infer<typeof appDataSchema>
