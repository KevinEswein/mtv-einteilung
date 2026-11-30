<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api/client'

const auth = useAuthStore()
const username = ref('')
const password = ref('')
const error = ref<string | null>(null)
const loading = ref(false)

async function onSubmit() {
  error.value = null
  loading.value = true
  try {
    await auth.login(username.value, password.value)
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      error.value = 'Name oder Passwort ist falsch.'
    } else {
      error.value = 'Anmeldung fehlgeschlagen. Bitte später erneut versuchen.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-slate-100 p-4">
    <form
      class="w-full max-w-sm space-y-4 rounded-xl border border-slate-300 bg-white p-6 shadow"
      @submit.prevent="onSubmit"
    >
      <h1 class="text-lg font-semibold">Anmelden</h1>
      <p v-if="error" class="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800">{{ error }}</p>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700" for="login-username">
          Name
        </label>
        <input
          id="login-username"
          v-model="username"
          type="text"
          required
          autocomplete="username"
          class="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700" for="login-password">
          Passwort
        </label>
        <input
          id="login-password"
          v-model="password"
          type="password"
          required
          autocomplete="current-password"
          class="w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </div>
      <button
        type="submit"
        :disabled="loading"
        class="w-full rounded-lg bg-indigo-600 px-4 py-3 font-medium text-white disabled:opacity-50"
      >
        {{ loading ? 'Anmelden …' : 'Anmelden' }}
      </button>
    </form>
  </div>
</template>
