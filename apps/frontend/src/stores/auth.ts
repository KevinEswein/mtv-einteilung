import { defineStore } from 'pinia'
import type { SessionUser } from '@mtv-einteilung/shared-types/dto'
import { apiFetch } from '@/api/client'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as SessionUser | null,
    initialized: false,
  }),
  actions: {
    async login(username: string, password: string) {
      this.user = await apiFetch<SessionUser>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
    },
    async logout() {
      await apiFetch('/api/auth/logout', { method: 'POST' })
      this.user = null
    },
    async fetchMe() {
      try {
        this.user = await apiFetch<SessionUser>('/api/auth/me')
      } catch {
        this.user = null
      } finally {
        this.initialized = true
      }
    },
  },
})
