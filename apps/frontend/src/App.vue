<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useTrainingDayStore } from '@/stores/trainingDay'
import { useMembersStore } from '@/stores/members'
import { useAuthStore } from '@/stores/auth'
import TrainingDayView from '@/views/TrainingDayView.vue'
import DayOverviewView from '@/views/DayOverviewView.vue'
import DataView from '@/views/DataView.vue'
import LoginView from '@/views/LoginView.vue'

type Tab = 'training' | 'overview' | 'data'

const tabs: { id: Tab; label: string }[] = [
  { id: 'training', label: 'Training' },
  { id: 'overview', label: 'Übersicht' },
  { id: 'data', label: 'Daten' },
]

const tab = ref<Tab>('training')
const trainingDay = useTrainingDayStore()
const members = useMembersStore()
const auth = useAuthStore()

onMounted(async () => {
  await auth.fetchMe()
})

watch(
  () => auth.user,
  (user) => {
    if (user) {
      members.load()
      trainingDay.load()
    }
  },
)

function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const datePart = date.toLocaleDateString('de-DE')
  const weekdayPart = date.toLocaleDateString('de-DE', { weekday: 'long' })
  return `${datePart} (${weekdayPart})`
}
</script>

<template>
  <div v-if="!auth.initialized" class="flex min-h-screen items-center justify-center bg-slate-100">
    <p class="text-slate-500">Lädt …</p>
  </div>

  <LoginView v-else-if="!auth.user" />

  <div
    v-else-if="auth.user.role === 'member'"
    class="min-h-screen bg-slate-100 text-slate-900"
  >
    <nav class="flex items-center justify-between border-b border-slate-300 bg-white px-4 py-2">
      <div>
        <h1 class="text-lg font-semibold">Live-Ansicht</h1>
        <p class="text-sm text-slate-500">{{ auth.user.clubName }}</p>
      </div>
      <button
        type="button"
        class="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
        @click="auth.logout()"
      >
        Abmelden
      </button>
    </nav>
    <DayOverviewView />
  </div>

  <div v-else class="min-h-screen bg-slate-100 pb-20 text-slate-900 sm:pb-0">
    <nav
      class="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-x-2 border-t border-slate-300 bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:static sm:border-b sm:border-t-0 sm:px-4 sm:py-2"
    >
      <div class="flex w-full gap-2 sm:w-auto sm:flex-wrap">
        <button
          v-for="t in tabs"
          :key="t.id"
          type="button"
          class="flex-1 rounded-lg px-3 py-2 text-base font-medium sm:flex-none sm:px-4 sm:text-lg"
          :class="tab === t.id ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-100'"
          @click="tab = t.id"
        >
          {{ t.label }}
        </button>
      </div>
      <div class="hidden items-center gap-3 sm:flex">
        <p v-if="trainingDay.current" class="text-sm text-slate-500">
          {{ formatDate(trainingDay.current.date) }} ({{ trainingDay.current.fieldCount }} Felder)
        </p>
        <button
          type="button"
          class="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          @click="auth.logout()"
        >
          Abmelden
        </button>
      </div>
    </nav>

    <TrainingDayView v-show="tab === 'training'" />
    <DayOverviewView v-show="tab === 'overview'" />
    <DataView v-show="tab === 'data'" />
  </div>
</template>
