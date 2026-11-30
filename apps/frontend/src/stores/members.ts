import { defineStore } from 'pinia'
import type { Member } from '@mtv-einteilung/shared-types'
import { createMember, fetchMembers, updateMember } from '@/api/members'

export const useMembersStore = defineStore('members', {
  state: () => ({
    members: [] as Member[],
    loaded: false,
  }),
  getters: {
    active: (state) => state.members.filter((member) => !member.archived),
    byId: (state) => {
      const map = new Map(state.members.map((member) => [member.id, member]))
      return (id: string) => map.get(id)
    },
  },
  actions: {
    /** Lädt die Mitgliederliste vom Server (einmal pro Login, siehe App.vue). */
    async load() {
      this.members = await fetchMembers()
      this.loaded = true
    },
    async add(name: string) {
      const trimmed = name.trim()
      if (!trimmed) {
        throw new Error('Name darf nicht leer sein.')
      }
      const member = await createMember(trimmed)
      this.members.push(member)
      return member
    },
    async rename(id: string, name: string) {
      const trimmed = name.trim()
      if (!trimmed) {
        throw new Error('Name darf nicht leer sein.')
      }
      const member = await updateMember(id, { name: trimmed })
      this.replaceOne(member)
      return member
    },
    async setArchived(id: string, archived: boolean) {
      const member = await updateMember(id, { archived })
      this.replaceOne(member)
      return member
    },
    replaceOne(member: Member) {
      const index = this.members.findIndex((candidate) => candidate.id === member.id)
      if (index === -1) {
        this.members.push(member)
      } else {
        this.members[index] = member
      }
    },
  },
})
