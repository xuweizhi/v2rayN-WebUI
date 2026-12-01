<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import UiIcon from './UiIcon.vue'
import AppearanceFontSelector from './AppearanceFontSelector.vue'
import {
  ACCENT_COLOR_OPTIONS,
  FONT_SIZE_OPTIONS,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  NAV_LAYOUT_OPTIONS,
  THEME_OPTIONS,
  UI_DENSITY_OPTIONS,
  UI_STYLE_OPTIONS,
  isDefaultAppearance,
  swatchBackground,
  type AppearanceChangeOptions,
  type AppearanceSettings,
  type ThemeMode,
} from '../Composables/appearance'

const { t } = useI18n()

const props = defineProps<{
  value: AppearanceSettings
}>()

const emit = defineEmits<{
  change: [patch: Partial<AppearanceSettings>, options?: AppearanceChangeOptions]
  reset: []
}>()

const open = ref(false)
const anchorRef = ref<HTMLElement | null>(null)
const customFontRequested = ref(false)

const currentStyleLabel = computed(() => {
  const opt = UI_STYLE_OPTIONS.find((item) => item.value === props.value.uiStyle)
  return opt ? t(opt.labelKey) : t('appearance.styles.modern')
})

const modified = computed(() => !isDefaultAppearance(props.value))

function selectTheme(theme: ThemeMode, event: MouseEvent) {
  emit('change', { theme }, { animateTheme: true, origin: { x: event.clientX, y: event.clientY } })
}

function adjustFontSize(delta: number) {
  const next = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, props.value.fontSize + delta))
  emit('change', { fontSize: next })
}

function handleReset() {
  customFontRequested.value = false
  emit('reset')
}

function handlePointerDown(event: PointerEvent) {
  if (!open.value) return
  if (event.target instanceof Node && !anchorRef.value?.contains(event.target)) {
    open.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    open.value = false
    anchorRef.value?.querySelector<HTMLButtonElement>('.appearance-trigger')?.focus()
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handlePointerDown)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', handlePointerDown)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="anchorRef" class="appearance-anchor">
    <button
      type="button"
      :class="['tool-button', 'appearance-trigger', { 'is-open': open }]"
      :aria-label="t('appearance.workshop')"
      :title="t('appearance.workshop')"
      :aria-expanded="open"
      aria-haspopup="dialog"
      @click="open = !open"
    >
      <UiIcon name="palette" :size="15" />
      <span class="appearance-trigger-label">{{ t('appearance.workshop') }}</span>
      <span class="appearance-trigger-dot" aria-hidden="true" />
    </button>

    <div v-if="open" class="appearance-popover" role="dialog" :aria-label="t('appearance.workshop')">
      <div class="appearance-popover-head">
        <div class="appearance-popover-title">
          <UiIcon name="palette" :size="15" />
          <strong>{{ t('appearance.workshop') }}</strong>
        </div>
        <div class="appearance-popover-head-right">
          <span class="appearance-badge">{{ currentStyleLabel }}</span>
          <button
            v-if="modified"
            type="button"
            class="appearance-icon-reset"
            :aria-label="t('appearance.resetDefault')"
            :title="t('appearance.resetDefault')"
            @click="handleReset"
          >
            <UiIcon name="reset" :size="13" />
          </button>
        </div>
      </div>

      <div class="appearance-section">
        <span class="appearance-section-label">{{ t('appearance.uiStyle') }}</span>
        <div class="style-thumb-grid">
          <button
            v-for="opt in UI_STYLE_OPTIONS"
            :key="opt.value"
            type="button"
            :class="['style-option', { 'is-active': value.uiStyle === opt.value }]"
            :aria-pressed="value.uiStyle === opt.value"
            @click="emit('change', { uiStyle: opt.value })"
          >
            <span :class="['style-thumb', `style-thumb--${opt.value}`]" aria-hidden="true">
              <span class="style-thumb-sidebar" />
              <span class="style-thumb-main">
                <span class="style-thumb-bar" />
                <span class="style-thumb-cards">
                  <span class="style-thumb-card is-accent" />
                  <span class="style-thumb-card" />
                </span>
              </span>
            </span>
            <span class="style-option-meta">
              <span>{{ t(opt.labelKey) }}</span>
              <UiIcon v-if="value.uiStyle === opt.value" name="check" :size="12" />
            </span>
          </button>
        </div>
      </div>

      <div class="appearance-section">
        <span class="appearance-section-label">{{ t('appearance.accentColor') }}</span>
        <div class="swatch-row">
          <button
            v-for="opt in ACCENT_COLOR_OPTIONS"
            :key="opt.value"
            type="button"
            :class="['swatch-btn', { 'is-active': value.color === opt.value }]"
            :style="{ background: swatchBackground(opt.value) }"
            :title="t(opt.labelKey)"
            :aria-label="t(opt.labelKey)"
            :aria-pressed="value.color === opt.value"
            @click="emit('change', { color: opt.value })"
          >
            <UiIcon v-if="value.color === opt.value" name="check" :size="12" />
          </button>
        </div>
        <div v-if="value.color === 'custom'" class="custom-color-row">
          <label class="color-picker-pill">
            <input
              type="color"
              :aria-label="t('appearance.primaryColor')"
              :value="value.primaryColor"
              @input="emit('change', { primaryColor: ($event.target as HTMLInputElement).value })"
            />
            <span>{{ t('appearance.primaryColor') }}</span>
            <code>{{ value.primaryColor }}</code>
          </label>
          <label class="color-picker-pill">
            <input
              type="color"
              :aria-label="t('appearance.secondaryColor')"
              :value="value.secondaryColor"
              @input="emit('change', { secondaryColor: ($event.target as HTMLInputElement).value })"
            />
            <span>{{ t('appearance.secondaryColor') }}</span>
            <code>{{ value.secondaryColor }}</code>
          </label>
        </div>
      </div>

      <div class="appearance-section">
        <span class="appearance-section-label">{{ t('appearance.navLayout') }}</span>
        <div class="layout-grid">
          <button
            v-for="opt in NAV_LAYOUT_OPTIONS"
            :key="opt.value"
            type="button"
            :class="['layout-option', { 'is-active': value.navLayout === opt.value }]"
            :aria-pressed="value.navLayout === opt.value"
            @click="emit('change', { navLayout: opt.value })"
          >
            <span :class="['layout-wire', `layout-wire--${opt.value}`]" aria-hidden="true">
              <span class="layout-wire-nav" />
              <span class="layout-wire-body" />
            </span>
            <span>{{ t(opt.labelKey) }}</span>
          </button>
        </div>
      </div>

      <div class="appearance-section">
        <span class="appearance-section-label">{{ t('appearance.fontFamily') }}</span>
        <AppearanceFontSelector
          :value="value"
          variant="popover"
          :custom-font-requested="customFontRequested"
          @change="emit('change', $event)"
          @update:custom-font-requested="customFontRequested = $event"
        />
      </div>

      <div class="appearance-section">
        <div class="appearance-section-head">
          <span class="appearance-section-label">{{ t('appearance.fontSize') }}</span>
          <span class="appearance-size-value">{{ value.fontSize }}px</span>
        </div>
        <div class="font-size-bar">
          <button
            type="button"
            class="size-step-btn"
            :disabled="value.fontSize <= MIN_FONT_SIZE"
            :aria-label="t('appearance.decreaseFontSize')"
            @click="adjustFontSize(-1)"
          >
            A-
          </button>
          <div class="size-preset-row">
            <button
              v-for="opt in FONT_SIZE_OPTIONS"
              :key="opt.value"
              type="button"
              :class="['size-preset-btn', { 'is-active': value.fontSize === opt.value }]"
              :aria-pressed="value.fontSize === opt.value"
              @click="emit('change', { fontSize: opt.value })"
            >
              {{ t(opt.labelKey) }}
            </button>
          </div>
          <button
            type="button"
            class="size-step-btn"
            :disabled="value.fontSize >= MAX_FONT_SIZE"
            :aria-label="t('appearance.increaseFontSize')"
            @click="adjustFontSize(1)"
          >
            A+
          </button>
        </div>
      </div>

      <div class="appearance-dual-row">
        <div class="appearance-section">
          <span class="appearance-section-label">{{ t('appearance.themeMode') }}</span>
          <div class="appearance-segment" role="group" :aria-label="t('appearance.themeMode')">
            <button
              v-for="opt in THEME_OPTIONS"
              :key="opt.value"
              type="button"
              :class="{ active: value.theme === opt.value }"
              :aria-pressed="value.theme === opt.value"
              @click="selectTheme(opt.value, $event)"
            >
              {{ t(opt.labelKey) }}
            </button>
          </div>
        </div>

        <div class="appearance-section">
          <span class="appearance-section-label">{{ t('appearance.uiDensity') }}</span>
          <div class="appearance-segment" role="group" :aria-label="t('appearance.uiDensity')">
            <button
              v-for="opt in UI_DENSITY_OPTIONS"
              :key="opt.value"
              type="button"
              :class="{ active: value.uiDensity === opt.value }"
              :aria-pressed="value.uiDensity === opt.value"
              @click="emit('change', { uiDensity: opt.value })"
            >
              {{ t(opt.labelKey) }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
