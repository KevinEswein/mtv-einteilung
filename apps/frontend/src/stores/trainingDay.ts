import { defineStore } from 'pinia'
import type { Round, TrainingDay } from '@mtv-einteilung/shared-types'
import {
  confirmRound as apiConfirmRound,
  fetchCurrentTrainingDay,
  fetchFinishedTrainingDays,
  finishTrainingDay as apiFinishTrainingDay,
  setFieldCount as apiSetFieldCount,
  setStrengthOrder as apiSetStrengthOrder,
  startTrainingDay as apiStartTrainingDay,
  undoLastRound as apiUndoLastRound,
} from '@/api/trainingDays'
import { createSerialRunner } from './serial'

const serial = createSerialRunner()

export const useTrainingDayStore = defineStore('trainingDay', {
  state: () => ({
    current: null as TrainingDay | null,
    finished: [] as TrainingDay[],
    loaded: false,
  }),
  actions: {
    /** Lädt laufenden und abgeschlossene Trainingstage vom Server (einmal pro Login). */
    async load() {
      const [current, finished] = await Promise.all([
        fetchCurrentTrainingDay(),
        fetchFinishedTrainingDays(),
      ])
      this.current = current
      this.finished = finished
      this.loaded = true
    },

    /**
     * Startet einen neuen Trainingstag. Solange ein Trainingstag läuft, muss er zuerst explizit
     * über `finishDay()` beendet werden (SPEC.md-Rückfrage: kein automatisches Abschließen) — die
     * lokale Prüfung hier erspart einen Server-Roundtrip für den häufigen Fall, die DB erzwingt
     * dasselbe (409) als eigentliche Quelle der Wahrheit.
     */
    async startDay(date: string, fieldCount: number) {
      return serial(async () => {
        if (this.current && this.current.status === 'running') {
          throw new Error(
            'Es läuft noch ein Trainingstag. Bitte zuerst über "Trainingstag beenden" abschließen.',
          )
        }
        this.current = await apiStartTrainingDay(date, fieldCount)
        return this.current
      })
    },

    async setFieldCount(fieldCount: number) {
      return serial(async () => {
        const day = this.requireCurrent()
        this.current = await apiSetFieldCount(day.id, fieldCount)
      })
    },

    /** Erster Klick auf einen Spieler hängt ihn als schwächsten Anwesenden an die Reihenfolge an. */
    async addToStrengthOrder(memberId: string) {
      return serial(async () => {
        const day = this.requireCurrent()
        if (day.strengthOrder.includes(memberId)) return
        this.current = await apiSetStrengthOrder(day.id, [...day.strengthOrder, memberId])
      })
    },

    async removeFromStrengthOrder(memberId: string) {
      return serial(async () => {
        const day = this.requireCurrent()
        this.current = await apiSetStrengthOrder(
          day.id,
          day.strengthOrder.filter((id) => id !== memberId),
        )
      })
    },

    /** Setzt die komplette Reihenfolge neu (z. B. nach Drag & Drop in der UI). */
    async reorderStrengthOrder(newOrder: string[]) {
      return serial(async () => {
        const day = this.requireCurrent()
        const known = new Set(day.strengthOrder)
        const provided = new Set(newOrder)
        if (known.size !== provided.size || [...known].some((id) => !provided.has(id))) {
          throw new Error('Die neue Reihenfolge muss genau dieselben Spieler enthalten.')
        }
        this.current = await apiSetStrengthOrder(day.id, newOrder)
      })
    },

    /** Speichert eine Runde dauerhaft. Erst ab diesem Aufruf zählt sie in der Historie. */
    async confirmRound(round: Omit<Round, 'id'>) {
      return serial(async () => {
        const day = this.requireCurrent()
        this.current = await apiConfirmRound(day.id, round)
        return this.current.rounds[this.current.rounds.length - 1]
      })
    },

    /** Macht ausschließlich die zuletzt bestätigte Runde rückgängig. */
    async undoLastRound() {
      return serial(async () => {
        const day = this.requireCurrent()
        this.current = await apiUndoLastRound(day.id)
      })
    },

    /** Schließt den laufenden Trainingstag ab und verschiebt ihn in die Historie. */
    async finishDay() {
      return serial(async () => {
        const day = this.requireCurrent()
        const finishedDay = await apiFinishTrainingDay(day.id)
        this.finished.unshift(finishedDay)
        this.current = null
      })
    },

    requireCurrent(): TrainingDay {
      if (!this.current) {
        throw new Error('Es läuft aktuell kein Trainingstag.')
      }
      return this.current
    },
  },
})
