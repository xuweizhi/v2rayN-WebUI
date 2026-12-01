<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import UiIcon from './UiIcon.vue'
import {
  DEFAULT_FONT_FAMILY,
  FONT_PRESET_OPTIONS,
  MAX_CUSTOM_FONT_PRESETS,
  createCustomFontPresetId,
  normalizeFontStylesheetUrl,
  type AppearanceSettings,
  type CustomFontPreset,
} from '../Composables/appearance'

const { t } = useI18n()

const props = defineProps<{
  value: AppearanceSettings
  variant: 'popover' | 'settings'
  customFontRequested: boolean
}>()

const emit = defineEmits<{
  change: [patch: Partial<AppearanceSettings>]
  'update:customFontRequested': [next: boolean]
}>()

const creatorOpen = ref(false)
const draftLabel = ref('')
const draftFamily = ref('')
const draftUrl = ref('')
const draftError = ref('')

const customPresets = computed(() => props.value.customFontPresets ?? [])
const isSettings = computed(() => props.variant === 'settings')
const atLimit = computed(() => customPresets.value.length >= MAX_CUSTOM_FONT_PRESETS)

const presetKey = computed(() => {
  const builtin = FONT_PRESET_OPTIONS.find((opt) => opt.value === props.value.fontFamily)
  if (builtin) return builtin.key
  const custom = customPresets.value.find((opt) => opt.fontFamily === props.value.fontFamily)
  if (custom) return `preset:${custom.id}`
  return 'custom'
})

const activeFontKey = computed(() =>
  props.customFontRequested || presetKey.value === 'custom' ? 'custom' : presetKey.value,
)

function suggestLabelFromFamily(fontFamily: string): string {
  const first = fontFamily.split(',')[0]?.trim().replace(/^['"]|['"]$/g, '') ?? ''
  return first.slice(0, 32)
}

function openCreator(seedFamily = '') {
  draftError.value = ''
  draftFamily.value = seedFamily
  draftLabel.value = seedFamily ? suggestLabelFromFamily(seedFamily) : ''
  draftUrl.value = ''
  creatorOpen.value = true
}

function closeCreator() {
  creatorOpen.value = false
  draftError.value = ''
}

function selectPreset(fontFamily: string) {
  emit('update:customFontRequested', false)
  emit('change', { fontFamily })
}

function resetFont() {
  emit('update:customFontRequested', false)
  emit('change', { fontFamily: DEFAULT_FONT_FAMILY })
}

function submitPreset() {
  const label = draftLabel.value.trim().slice(0, 32)
  const fontFamily = draftFamily.value.trim().slice(0, 240)
  const rawUrl = draftUrl.value.trim()

  if (!label) {
    draftError.value = t('appearance.fontErrors.nameRequired')
    return
  }
  if (!fontFamily) {
    draftError.value = t('appearance.fontErrors.familyRequired')
    return
  }
  if (atLimit.value) {
    draftError.value = t('appearance.fontErrors.limitReached', { max: MAX_CUSTOM_FONT_PRESETS })
    return
  }
  const duplicate =
    FONT_PRESET_OPTIONS.some((opt) => opt.value === fontFamily) ||
    customPresets.value.some((opt) => opt.fontFamily === fontFamily)
  if (duplicate) {
    draftError.value = t('appearance.fontErrors.duplicate')
    return
  }
  const stylesheetUrl = rawUrl ? normalizeFontStylesheetUrl(rawUrl) : undefined
  if (rawUrl && !stylesheetUrl) {
    draftError.value = t('appearance.fontErrors.invalidUrl')
    return
  }

  const nextPreset: CustomFontPreset = stylesheetUrl
    ? { id: createCustomFontPresetId(customPresets.value), label, fontFamily, stylesheetUrl }
    : { id: createCustomFontPresetId(customPresets.value), label, fontFamily }

  emit('update:customFontRequested', false)
  emit('change', {
    customFontPresets: [...customPresets.value, nextPreset],
    fontFamily: nextPreset.fontFamily,
  })
  draftLabel.value = ''
  draftFamily.value = ''
  draftUrl.value = ''
  draftError.value = ''
  creatorOpen.value = false
}

function removePreset(preset: CustomFontPreset) {
  const nextPresets = customPresets.value.filter((item) => item.id !== preset.id)
  const patch: Partial<AppearanceSettings> = { customFontPresets: nextPresets }
  if (props.value.fontFamily === preset.fontFamily) {
    emit('update:customFontRequested', false)
    patch.fontFamily = DEFAULT_FONT_FAMILY
  }
  emit('change', patch)
}
</script>

<template>
  <div class="font-selector-stack">
    <div class="font-chip-grid">
      <button
        v-for="opt in FONT_PRESET_OPTIONS"
        :key="opt.key"
        type="button"
        :class="['font-chip', { 'font-chip--rich': isSettings, 'is-active': activeFontKey === opt.key }]"
        :style="isSettings ? undefined : { fontFamily: opt.value }"
        :aria-pressed="activeFontKey === opt.key"
        @click="selectPreset(opt.value)"
      >
        <span v-if="isSettings" class="font-chip-sample" :style="{ fontFamily: opt.value }" aria-hidden="true">Aa</span>
        <span :style="isSettings ? { fontFamily: opt.value } : undefined">{{ t(opt.labelKey) }}</span>
      </button>

      <span
        v-for="preset in customPresets"
        :key="preset.id"
        :class="['font-chip-group', { 'font-chip-group--rich': isSettings, 'is-active': activeFontKey === `preset:${preset.id}` }]"
      >
        <button
          type="button"
          :class="['font-chip', 'font-chip--grouped', { 'font-chip--rich': isSettings, 'is-active': activeFontKey === `preset:${preset.id}` }]"
          :style="isSettings ? undefined : { fontFamily: preset.fontFamily }"
          :title="preset.stylesheetUrl ? `${preset.fontFamily} · ${t('appearance.webFontBadge')}` : preset.fontFamily"
          :aria-pressed="activeFontKey === `preset:${preset.id}`"
          @click="selectPreset(preset.fontFamily)"
        >
          <span v-if="isSettings" class="font-chip-sample" :style="{ fontFamily: preset.fontFamily }" aria-hidden="true">Aa</span>
          <span :style="isSettings ? { fontFamily: preset.fontFamily } : undefined">{{ preset.label }}</span>
          <span v-if="preset.stylesheetUrl" class="font-chip-web-dot" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="font-chip-remove"
          :aria-label="t('appearance.removeFontPreset', { name: preset.label })"
          :title="t('appearance.removeFontPreset', { name: preset.label })"
          @click="removePreset(preset)"
        >
          ×
        </button>
      </span>

      <button
        type="button"
        :class="['font-chip', { 'font-chip--rich': isSettings, 'is-active': activeFontKey === 'custom' }]"
        :aria-pressed="activeFontKey === 'custom'"
        @click="emit('update:customFontRequested', true)"
      >
        <span>{{ t('appearance.fonts.custom') }}</span>
      </button>

      <button
        type="button"
        :class="['font-chip', 'font-chip--add', { 'font-chip--rich': isSettings, 'is-active': creatorOpen }]"
        :aria-expanded="creatorOpen"
        :disabled="atLimit && !creatorOpen"
        :title="atLimit ? t('appearance.fontErrors.limitReached', { max: MAX_CUSTOM_FONT_PRESETS }) : t('appearance.addFontPresetTitle')"
        @click="creatorOpen ? closeCreator() : openCreator()"
      >
        <span>{{ t('appearance.addFontPreset') }}</span>
      </button>
    </div>

    <div v-if="activeFontKey === 'custom'" :class="['font-custom-row', { wide: isSettings }]">
      <input
        type="text"
        :aria-label="t('appearance.customFontInputLabel')"
        :value="value.fontFamily"
        :placeholder="t('appearance.customFontPlaceholder')"
        @input="emit('change', { fontFamily: ($event.target as HTMLInputElement).value })"
      />
      <button
        v-if="!atLimit && value.fontFamily.trim()"
        type="button"
        :class="isSettings ? 'button' : 'font-save-preset-btn'"
        @click="openCreator(value.fontFamily.trim())"
      >
        {{ t('appearance.saveAsPreset') }}
      </button>
      <button
        v-if="isSettings"
        type="button"
        class="button"
        @click="resetFont"
      >
        {{ t('appearance.resetFont') }}
      </button>
      <button
        v-else
        type="button"
        class="appearance-icon-reset"
        :aria-label="t('appearance.resetFont')"
        :title="t('appearance.resetFont')"
        @click="resetFont"
      >
        <UiIcon name="reset" :size="13" />
      </button>
    </div>

    <form v-if="creatorOpen" :class="['font-preset-creator', { wide: isSettings }]" @submit.prevent="submitPreset">
      <div class="font-preset-creator-head">
        <strong>{{ t('appearance.creatorTitle') }}</strong>
        <small>{{ t('appearance.creatorHint') }}</small>
      </div>
      <div class="font-preset-creator-fields">
        <label>
          {{ t('appearance.creatorName') }}
          <input
            v-model="draftLabel"
            type="text"
            :aria-label="t('appearance.creatorName')"
            maxlength="32"
            :placeholder="t('appearance.creatorNamePlaceholder')"
            @input="draftError = ''"
          />
        </label>
        <label>
          {{ t('appearance.creatorFamily') }}
          <input
            v-model="draftFamily"
            type="text"
            :aria-label="t('appearance.creatorFamily')"
            maxlength="240"
            :placeholder="t('appearance.creatorFamilyPlaceholder')"
            @input="draftError = ''"
          />
        </label>
        <label>
          {{ t('appearance.creatorUrl') }}
          <input
            v-model="draftUrl"
            type="text"
            :aria-label="t('appearance.creatorUrl')"
            :placeholder="t('appearance.creatorUrlPlaceholder')"
            @input="draftError = ''"
          />
        </label>
      </div>
      <div class="font-preset-preview" :style="{ fontFamily: draftFamily.trim() || value.fontFamily }">
        <span>{{ t('appearance.livePreview') }}</span>
        <p>{{ t('appearance.previewSample') }}</p>
      </div>
      <div v-if="draftError" class="font-preset-error" role="alert">
        {{ draftError }}
      </div>
      <div class="font-preset-creator-actions">
        <button type="button" class="button" @click="closeCreator">{{ t('common.cancel') }}</button>
        <button type="submit" class="button primary">{{ t('appearance.saveAndApply') }}</button>
      </div>
    </form>
  </div>
</template>
