import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

import TrainingDayView from '@/views/TrainingDayView.vue'
import { useMembersStore } from '@/stores/members'
import { useTrainingDayStore } from '@/stores/trainingDay'
import { useRoundDraftStore } from '@/stores/roundDraft'
import { freshPinia } from '@/test/setupPinia'
import { resetFakeMembersApi } from '@/test/fakeMembersApi'
import { resetFakeTrainingDaysApi } from '@/test/fakeTrainingDaysApi'

vi.mock('@/api/members', () => import('@/test/fakeMembersApi'))
vi.mock('@/api/trainingDays', () => import('@/test/fakeTrainingDaysApi'))

async function seedElevenMembers(): Promise<string[]> {
  const members = useMembersStore()
  const created = await Promise.all(
    Array.from({ length: 11 }, (_, i) => members.add(`Spieler ${i + 1}`)),
  )
  return created.map((member) => member.id)
}

describe('TrainingDayView (Integration)', () => {
  beforeEach(() => {
    resetFakeMembersApi()
    resetFakeTrainingDaysApi()
    freshPinia()
  })

  it('durchläuft den kompletten Ablauf: Tag starten, Reihenfolge, Pause/Einzel, Vorschlag, Retry, Tausch, Bestätigen', async () => {
    const ids = await seedElevenMembers()
    const wrapper = mount(TrainingDayView)
    const trainingDay = useTrainingDayStore()
    const roundDraft = useRoundDraftStore()

    // Trainingstag mit 3 Feldern starten (erst danach ist die Mitglieder-Ansicht aktiv). Das
    // Starten geht über die API (gemockt), daher auf das tatsächliche Eintreffen warten statt nur
    // auf einen einzelnen nextTick.
    await wrapper.find('input[type="date"]').setValue('2026-11-19')
    const fieldCountInput = wrapper
      .findAll('input[type="number"]')
      .find((i) => i.element.closest('form'))!
    await fieldCountInput.setValue(3)
    await wrapper.find('form').trigger('submit')
    await vi.waitFor(() => expect(trainingDay.current).not.toBeNull())
    await nextTick()

    // Schritt 1-2: alle 11 Mitglieder als Schaltflächen anklicken -> Stärken-Reihenfolge.
    const rosterSection = wrapper.findAll('section').find((s) => s.text().includes('Anwesende'))!
    const rosterButtons = rosterSection
      .findAll('button')
      .filter((b) => b.attributes('type') !== 'submit')
    expect(rosterButtons).toHaveLength(11)
    for (const button of rosterButtons) {
      await button.trigger('click')
    }
    // Die Klicks laufen seriell über die Store-Queue (siehe stores/serial.ts) — erst nach allen
    // 11 abgeschlossenen Server-Roundtrips liegt die komplette Reihenfolge vor.
    await vi.waitFor(() => expect(trainingDay.current?.strengthOrder).toHaveLength(11))
    await nextTick()
    expect(wrapper.text()).toContain('11.')

    expect(wrapper.text()).toContain('Einzel & Pause')
    // SPEC.md-Beispiel: 11 Spieler auf 3 Feldern -> 2 Doppel, 1 Einzel, 1 Pause.
    expect(wrapper.text()).toContain('2 Doppel')
    expect(wrapper.text()).toContain('1 Einzel')
    expect(wrapper.text()).toContain('1 Pause')

    // Schritt 5: 1 Pause + 2 Einzel auswählen (rein lokal im roundDraft-Store, kein API-Call).
    roundDraft.togglePaused(ids[0])
    roundDraft.toggleSingles(ids[1])
    roundDraft.toggleSingles(ids[2])
    await nextTick()

    const startButton = wrapper.findAll('button').find((b) => b.text() === 'Einteilung starten')!
    expect(startButton.attributes('disabled')).toBeUndefined()

    // Schritt 6: Einteilung starten (lokale Suche, kein API-Call).
    await startButton.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('Vorschlag')
    expect(roundDraft.doublesCourts).toHaveLength(2)

    // Kein Spieler doppelt und keiner fehlt im Vorschlag + Pause/Einzel.
    const used = [
      ...roundDraft.doublesCourts!.flatMap((c) => [...c.teamA, ...c.teamB]),
      ...roundDraft.singlesIds,
      ...roundDraft.pausedIds,
    ]
    expect(new Set(used)).toEqual(new Set(ids))
    expect(used).toHaveLength(11)

    // Schritt 7: Retry liefert einen anderen Vorschlag.
    const beforeRetry = JSON.stringify(roundDraft.doublesCourts)
    const retryButton = wrapper.findAll('button').find((b) => b.text() === 'Retry')!
    await retryButton.trigger('click')
    await nextTick()
    expect(JSON.stringify(roundDraft.doublesCourts)).not.toBe(beforeRetry)
    expect(roundDraft.discardedProposals).toHaveLength(1)

    // Schritt 8: zwei Spieler antippen, um sie zu tauschen (Pause gegen Doppel-Spieler).
    // Wichtig: nur innerhalb der "Vorschlag"-Sektion suchen — derselbe Name steht z. B. auch in
    // der (deaktivierten) Mitglieder-Rangliste darüber, exakter Text wegen "Spieler 1" vs. "Spieler 10/11".
    const pausedId = roundDraft.pausedIds[0]
    const doublesId = roundDraft.doublesCourts![0].teamA[0]
    const proposalSection = wrapper.findAll('section').find((s) => s.text().includes('Vorschlag'))!
    const findButtonByPlayer = (id: string) => {
      const label = `Spieler ${ids.indexOf(id) + 1}`
      return proposalSection.findAll('button').find((b) => b.text().trim() === label)
    }

    await findButtonByPlayer(pausedId)!.trigger('click')
    await findButtonByPlayer(doublesId)!.trigger('click')
    await nextTick()
    expect(roundDraft.pausedIds).toEqual([doublesId])
    expect(roundDraft.doublesCourts![0].teamA[0]).toBe(pausedId)

    // Schritt 9: Runde bestätigen (geht über die API). Auf den Entwurf-Reset warten, nicht nur
    // auf die Rundenzahl — der Reset läuft in derselben Aktion erst NACH dem Server-Roundtrip.
    const confirmButton = wrapper.findAll('button').find((b) => b.text() === 'Runde bestätigen')!
    await confirmButton.trigger('click')
    await vi.waitFor(() => expect(roundDraft.doublesCourts).toBeNull())
    await nextTick()

    expect(trainingDay.current?.rounds).toHaveLength(1)
    expect(roundDraft.doublesCourts).toBeNull()
    // Schritt 10: zurück zu Schritt 5.
    expect(wrapper.text()).toContain('Einzel & Pause')
    expect(wrapper.text()).toContain('1 bestätigte Runde(n)')
  })
})
