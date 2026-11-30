import type { TrainingDay } from './index.js'

/** Rolle eines Nutzer-Accounts innerhalb eines Vereins. */
export type UserRole = 'trainer' | 'member'

export interface LoginRequest {
  username: string
  password: string
}

export interface SessionUser {
  id: string
  username: string
  role: UserRole
  clubName: string
}

export interface CreateMemberRequest {
  name: string
}

export interface UpdateMemberRequest {
  name?: string
  archived?: boolean
}

export interface StartTrainingDayRequest {
  date: string
  fieldCount: number
}

export interface SetFieldCountRequest {
  fieldCount: number
}

export interface SetStrengthOrderRequest {
  strengthOrder: string[]
}

export interface ConfirmRoundRequest {
  courts: TrainingDay['rounds'][number]['courts']
  singles?: TrainingDay['rounds'][number]['singles']
  pausedPlayerIds: string[]
}

export interface ApiErrorBody {
  error: string
  message?: string
}
