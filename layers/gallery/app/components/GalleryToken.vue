<script setup lang="ts">
import type { GalleryTokenStatus } from '#layers/gallery/shared/types/types'

const props = defineProps<{ username: string; eventId: string }>()

const base = computed(() => `/api/galleries/${props.username}/${props.eventId}/token`)
const { data: token, status, error, refresh } = useGalleryToken(props.username, props.eventId)

const hasToken = computed(() => !!token.value && !error.value)

type Action = 'create' | 'extend' | 'revoke' | 'delete'
const action = ref<Action | null>(null)
const open = ref(false)
const days = ref(30)
const loading = ref(false)
const errorMessage = ref<string | null>(null)
const copied = ref(false)

watch(action, (a) => {
  if (a) open.value = true
})
watch(open, (isOpen) => {
  if (!isOpen) {
    action.value = null
    errorMessage.value = null
  }
})

function closeModal() {
  open.value = false
}

function openAction(a: Action) {
  days.value = a === 'extend' ? 7 : 30
  action.value = a
}

const titles: Record<Action, string> = {
  create: 'Create Access Token',
  extend: 'Extend Access Token',
  revoke: 'Revoke Access Token',
  delete: 'Delete Access Token',
}

const needsDays = computed(() => action.value === 'create' || action.value === 'extend')
const daysValid = computed(() => Number.isInteger(days.value) && days.value >= 1 && days.value <= 3650)

async function onConfirm() {
  if (!action.value) return
  if (needsDays.value && !daysValid.value) {
    errorMessage.value = 'Enter a whole number of days between 1 and 3650.'
    return
  }
  loading.value = true
  errorMessage.value = null
  try {
    switch (action.value) {
      case 'create':
        await $fetch(base.value, { method: 'POST', body: { validDays: days.value } })
        break
      case 'extend':
        await $fetch(`${base.value}/extend`, { method: 'POST', body: { days: days.value } })
        break
      case 'revoke':
        await $fetch(`${base.value}/revoke`, { method: 'POST' })
        break
      case 'delete':
        await $fetch(base.value, { method: 'DELETE' })
        break
    }
    open.value = false
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; statusMessage?: string; message?: string }
    errorMessage.value = err?.data?.message ?? err?.statusMessage ?? err?.message ?? 'Action failed'
  } finally {
    loading.value = false
  }
}

async function onRestore() {
  loading.value = true
  errorMessage.value = null
  try {
    await $fetch(`${base.value}/restore`, { method: 'POST' })
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; statusMessage?: string; message?: string }
    errorMessage.value = err?.data?.message ?? err?.statusMessage ?? err?.message ?? 'Failed to restore token'
  } finally {
    loading.value = false
  }
}

async function copyLink() {
  if (!token.value) return
  await navigator.clipboard.writeText(token.value.url)
  copied.value = true
  setTimeout(() => { copied.value = false }, 1500)
}

function formatDay(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function badgeClass(s: GalleryTokenStatus) {
  return s === 'active'
    ? 'inline-block px-3 py-1 bg-black text-white text-[9px] tracking-[0.3em] uppercase font-normal'
    : 'inline-block px-3 py-1 border border-black text-black text-[9px] tracking-[0.3em] uppercase font-normal'
}
</script>

<template>
  <div class="border border-black p-6 mb-6">
    <p class="text-[10px] tracking-[0.35em] uppercase text-gray-400 mb-4">Client Access Token</p>

    <div v-if="status !== 'success' && status !== 'error'" class="h-8" />

    <UAlert
      v-else-if="error && error.statusCode !== 404"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Failed to load token"
      :description="error.statusMessage || error.message || 'An unexpected error occurred.'"
    />

    <div v-else-if="!hasToken" class="space-y-3">
      <p class="text-sm text-gray-400 font-light">
        No token yet — clients cannot open this gallery until you create one.
      </p>
      <UButton
        color="neutral"
        variant="solid"
        label="Create token"
        class="text-[10px] tracking-[0.25em] uppercase"
        @click="openAction('create')"
      />
    </div>

    <div v-else-if="token" class="space-y-4">
      <UAlert
        v-if="errorMessage && !open"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Action failed"
        :description="errorMessage"
        :close="{ onClick: () => { errorMessage = null } }"
      />

      <div class="flex items-center gap-4">
        <span :class="badgeClass(token.status)">{{ token.status }}</span>
        <span class="text-sm text-gray-600 italic">
          {{ token.status === 'expired' ? 'Expired' : 'Valid through' }} {{ formatDay(token.validUntil) }}
        </span>
      </div>

      <div class="flex items-center gap-2 border border-gray-100 p-3">
        <code class="text-xs font-mono text-gray-600 break-all flex-1">{{ token.url }}</code>
        <UButton
          :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
          color="neutral"
          variant="ghost"
          aria-label="Copy link"
          class="text-gray-400 hover:text-black"
          @click="copyLink"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <UButton
          color="neutral"
          variant="solid"
          label="Extend"
          :disabled="token.status === 'revoked' || loading"
          class="text-[10px] tracking-[0.25em] uppercase"
          @click="openAction('extend')"
        />
        <UButton
          v-if="token.status === 'revoked'"
          color="neutral"
          variant="outline"
          label="Restore"
          :loading="loading"
          :disabled="loading"
          class="text-[10px] tracking-[0.25em] uppercase"
          @click="onRestore"
        />
        <UButton
          v-else
          color="neutral"
          variant="outline"
          label="Revoke"
          :disabled="loading"
          class="text-[10px] tracking-[0.25em] uppercase"
          @click="openAction('revoke')"
        />
        <UButton
          icon="i-lucide-trash-2"
          color="neutral"
          variant="ghost"
          aria-label="Delete token"
          class="text-gray-400 hover:text-black"
          :disabled="loading"
          @click="openAction('delete')"
        />
      </div>
    </div>

    <UModal v-model:open="open" :title="action ? titles[action] : ''">
      <template #body>
        <div class="space-y-4">
          <UAlert
            v-if="errorMessage"
            color="error"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            title="Action failed"
            :description="errorMessage"
            :close="{ onClick: () => { errorMessage = null } }"
          />

          <UFormField
            v-if="needsDays"
            :label="action === 'create' ? 'Valid for (days)' : 'Add days'"
            :description="action === 'extend' && token?.status === 'expired'
              ? 'The token is expired: the new period starts today.'
              : 'Counted from today for a new token, or added to the current expiry.'"
          >
            <UInput v-model.number="days" type="number" :min="1" :max="3650" class="w-full" />
          </UFormField>

          <UAlert
            v-else-if="action === 'revoke'"
            color="info"
            variant="subtle"
            icon="i-lucide-ban"
            title="Disable the client link"
            description="The link stops working right away (cached sessions can take a few minutes to notice). You can restore it later."
          />

          <UAlert
            v-else-if="action === 'delete'"
            color="error"
            variant="subtle"
            icon="i-lucide-trash-2"
            title="Delete token permanently"
            description="The link stops working and cannot be restored. You can create a new token afterwards."
          />
        </div>
      </template>

      <template #footer>
        <div class="flex items-center justify-end gap-3">
          <UButton
            label="Cancel"
            color="neutral"
            variant="ghost"
            :disabled="loading"
            @click="closeModal"
          />
          <UButton
            :label="action === 'create' ? 'Create' : action === 'extend' ? 'Extend' : action === 'revoke' ? 'Revoke' : 'Delete'"
            color="neutral"
            variant="solid"
            class="text-[10px] tracking-[0.25em] uppercase"
            :loading="loading"
            :disabled="loading"
            @click="onConfirm"
          />
        </div>
      </template>
    </UModal>
  </div>
</template>
