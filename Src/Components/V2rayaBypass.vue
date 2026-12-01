<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApiError } from '../Composables/types'

const props = defineProps<{ requestState: (enabled?: boolean) => Promise<{ enabled?: boolean } | null> }>()
const { t } = useI18n()
const enabled = ref<boolean | null>(null)
const busy = ref(false)
const error = ref('')

async function sync(value?: boolean) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    const result = await props.requestState(value)
    enabled.value = typeof result?.enabled === 'boolean' ? result.enabled : null
    if (value !== undefined && enabled.value !== value) error.value = t('settings.bypassUnavailable')
  } catch (e) {
    enabled.value = null
    const failure = e as ApiError
    if (failure.name !== 'AbortError' && (value !== undefined || ![404, 405].includes(failure.status || 0))) {
      error.value = t(failure.status === 409 ? 'settings.bypassConflict' : 'settings.bypassUnavailable')
    }
  } finally {
    busy.value = false
  }
}

const refresh = () => sync()
onMounted(() => {
  void refresh()
  window.addEventListener('focus', refresh)
})
onUnmounted(() => window.removeEventListener('focus', refresh))
</script>

<template>
  <section v-if="enabled !== null || error" class="form-section settings-subsection" :aria-busy="busy">
    <div class="section-heading">
      <div>
        <h2 id="v2raya-bypass-title">{{ t('settings.bypassTitle') }}</h2>
        <small id="v2raya-bypass-description">{{ t('settings.bypassHint') }}</small>
      </div>
      <button v-if="enabled !== null" type="button" class="button bypass-toggle" role="switch"
        aria-labelledby="v2raya-bypass-title" aria-describedby="v2raya-bypass-description"
        :aria-checked="enabled" :disabled="busy" @click="sync(!enabled)">
        <span class="bypass-track" aria-hidden="true"></span>
        {{ busy ? t('common.working') : enabled ? t('settings.bypassOn') : t('settings.bypassOff') }}
      </button>
      <button v-else type="button" class="button" :disabled="busy" @click="refresh">{{ t('common.refresh') }}</button>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
  </section>
</template>

<style scoped>
.bypass-toggle { display: inline-flex; align-items: center; gap: var(--space-2); }
.bypass-track { display: inline-flex; align-items: center; width: 26px; height: 16px; padding: 2px; border: 1px solid currentColor; border-radius: 12px; }
.bypass-track::after { content: ''; width: 10px; height: 10px; border-radius: 50%; background: currentColor; }
.bypass-toggle[aria-checked="true"] .bypass-track { justify-content: flex-end; color: var(--success); }
</style>
