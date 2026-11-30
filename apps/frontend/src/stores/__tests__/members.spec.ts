import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useMembersStore } from '@/stores/members'
import { freshPinia } from '@/test/setupPinia'
import { resetFakeMembersApi } from '@/test/fakeMembersApi'

vi.mock('@/api/members', () => import('@/test/fakeMembersApi'))

describe('members store', () => {
  beforeEach(() => {
    resetFakeMembersApi()
    freshPinia()
  })

  it('legt ein Mitglied an', async () => {
    const store = useMembersStore()
    const member = await store.add('Anna')
    expect(store.members).toHaveLength(1)
    expect(member.name).toBe('Anna')
    expect(member.archived).toBe(false)
  })

  it('lehnt leere Namen ab', async () => {
    const store = useMembersStore()
    await expect(store.add('   ')).rejects.toThrowError()
  })

  it('benennt ein Mitglied um', async () => {
    const store = useMembersStore()
    const member = await store.add('Anna')
    await store.rename(member.id, 'Annika')
    expect(store.members[0].name).toBe('Annika')
  })

  it('archiviert und reaktiviert ein Mitglied, ohne es zu löschen', async () => {
    const store = useMembersStore()
    const member = await store.add('Anna')
    await store.setArchived(member.id, true)
    expect(store.members).toHaveLength(1)
    expect(store.active).toHaveLength(0)

    await store.setArchived(member.id, false)
    expect(store.active).toHaveLength(1)
  })

  it('lädt die Mitgliederliste vom Server (neue Pinia-Instanz, derselbe Server-Zustand)', async () => {
    const store = useMembersStore()
    await store.add('Anna')

    freshPinia()
    const reloaded = useMembersStore()
    await reloaded.load()
    expect(reloaded.members).toHaveLength(1)
    expect(reloaded.members[0].name).toBe('Anna')
  })
})
