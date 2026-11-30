import { apiFetch } from './client'
import type { Round, TrainingDay } from '@mtv-einteilung/shared-types'
import type { ConfirmRoundRequest } from '@mtv-einteilung/shared-types/dto'

export function fetchCurrentTrainingDay(): Promise<TrainingDay | null> {
  return apiFetch<TrainingDay | null>('/api/training-days/current')
}

export function fetchFinishedTrainingDays(): Promise<TrainingDay[]> {
  return apiFetch<TrainingDay[]>('/api/training-days')
}

export function startTrainingDay(date: string, fieldCount: number): Promise<TrainingDay> {
  return apiFetch<TrainingDay>('/api/training-days', {
    method: 'POST',
    body: JSON.stringify({ date, fieldCount }),
  })
}

export function setFieldCount(id: string, fieldCount: number): Promise<TrainingDay> {
  return apiFetch<TrainingDay>(`/api/training-days/${id}/field-count`, {
    method: 'PATCH',
    body: JSON.stringify({ fieldCount }),
  })
}

export function setStrengthOrder(id: string, strengthOrder: string[]): Promise<TrainingDay> {
  return apiFetch<TrainingDay>(`/api/training-days/${id}/strength-order`, {
    method: 'PUT',
    body: JSON.stringify({ strengthOrder }),
  })
}

export function confirmRound(id: string, round: Omit<Round, 'id'>): Promise<TrainingDay> {
  const body: ConfirmRoundRequest = round
  return apiFetch<TrainingDay>(`/api/training-days/${id}/rounds`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function undoLastRound(id: string): Promise<TrainingDay> {
  return apiFetch<TrainingDay>(`/api/training-days/${id}/rounds/last`, { method: 'DELETE' })
}

export function finishTrainingDay(id: string): Promise<TrainingDay> {
  return apiFetch<TrainingDay>(`/api/training-days/${id}/finish`, { method: 'POST' })
}
