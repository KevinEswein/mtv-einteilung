import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useTrainingDayStore } from '@/stores/trainingDay'
import type { Round } from '@mtv-einteilung/shared-types'
import { freshPinia } from '@/test/setupPinia'
import { resetFakeTrainingDaysApi } from '@/test/fakeTrainingDaysApi'

vi.mock('@/api/trainingDays', () => import('@/test/fakeTrainingDaysApi'))

const sampleRound: Omit<Round, 'id'> = {
  courts: [{ fieldNumber: 1, teamA: ['p1', 'p2'], teamB: ['p3', 'p4'] }],
  pausedPlayerIds: [],
}

describe('trainingDay store', () => {
  beforeEach(() => {
    resetFakeTrainingDaysApi()
    freshPinia()
  })

  it('startet einen Trainingstag mit leerer Historie', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 3)
    expect(store.current?.status).toBe('running')
    expect(store.current?.rounds).toHaveLength(0)
  })

  it('verweigert einen neuen Trainingstag, solange einer läuft', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 3)
    await expect(store.startDay('2026-11-20', 3)).rejects.toThrowError()
  })

  it('erlaubt einen neuen Trainingstag, nachdem der alte explizit beendet wurde', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 3)
    await store.finishDay()
    await store.startDay('2026-11-20', 3)
    expect(store.current?.date).toBe('2026-11-20')
    expect(store.finished).toHaveLength(1)
    expect(store.finished[0].status).toBe('finished')
  })

  it('hängt Spieler an die Stärken-Reihenfolge an, entfernt und sortiert sie um', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 2)
    await store.addToStrengthOrder('p1')
    await store.addToStrengthOrder('p2')
    await store.addToStrengthOrder('p3')
    expect(store.current?.strengthOrder).toEqual(['p1', 'p2', 'p3'])

    await store.removeFromStrengthOrder('p2')
    expect(store.current?.strengthOrder).toEqual(['p1', 'p3'])

    await store.reorderStrengthOrder(['p3', 'p1'])
    expect(store.current?.strengthOrder).toEqual(['p3', 'p1'])
  })

  it('nur bestätigte Runden landen in der Historie', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 1)
    expect(store.current?.rounds).toHaveLength(0)

    await store.confirmRound(sampleRound)
    expect(store.current?.rounds).toHaveLength(1)
    expect(store.current?.rounds[0].courts).toEqual(sampleRound.courts)
  })

  it('macht nur die zuletzt bestätigte Runde rückgängig', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 1)
    await store.confirmRound(sampleRound)
    await store.confirmRound(sampleRound)
    expect(store.current?.rounds).toHaveLength(2)

    await store.undoLastRound()
    expect(store.current?.rounds).toHaveLength(1)
  })

  it('lädt den laufenden Trainingstag inkl. Historie über eine neue Pinia-Instanz hinweg erneut vom Server', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 3)
    await store.addToStrengthOrder('p1')
    await store.confirmRound(sampleRound)

    freshPinia()
    const reloaded = useTrainingDayStore()
    await reloaded.load()
    expect(reloaded.current?.status).toBe('running')
    expect(reloaded.current?.strengthOrder).toEqual(['p1'])
    expect(reloaded.current?.rounds).toHaveLength(1)
  })

  it('speichert eine Runde mit Doppel, Einzel und Pause unverändert über ein erneutes Laden hinweg', async () => {
    const store = useTrainingDayStore()
    await store.startDay('2026-11-19', 2)
    for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7']) {
      await store.addToStrengthOrder(id)
    }

    const round: Omit<Round, 'id'> = {
      courts: [{ fieldNumber: 1, teamA: ['p1', 'p2'], teamB: ['p3', 'p4'] }],
      singles: { fieldNumber: 2, playerA: 'p5', playerB: 'p6' },
      pausedPlayerIds: ['p7'],
    }
    await store.confirmRound(round)

    const beforeReload = JSON.parse(JSON.stringify(store.current))

    freshPinia()
    const reloaded = useTrainingDayStore()
    await reloaded.load()
    expect(reloaded.current).toEqual(beforeReload)
    expect(reloaded.current?.rounds[0].courts).toEqual(round.courts)
    expect(reloaded.current?.rounds[0].singles).toEqual(round.singles)
    expect(reloaded.current?.rounds[0].pausedPlayerIds).toEqual(round.pausedPlayerIds)
  })
})
