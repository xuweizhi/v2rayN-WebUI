<script setup lang="ts">
import { computed, ref } from 'vue'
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

const customFontRequested = ref(false)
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
</script>

<template>
  <section class="settings-section form-section appearance-settings-card" :aria-label="t('appearance.cardTitle')">
    <div class="section-heading appearance-card-head">
      <div>
        <h2>{{ t('appearance.cardTitle') }}</h2>
        <small>{{ t('appearance.cardDesc') }}</small>
      </div>
      <button
        type="button"
        class="button appearance-reset-btn"
        :disabled="!modified"
        @click="handleReset"
      >
        <UiIcon name="reset" :size="13" />
        {{ t('appearance.resetDefault') }}
      </button>
    </div>

    <div class="appearance-settings-body">
      <div class="appearance-field-group">
        <span class="appearance-field-label">{{ t('appearance.uiStyle') }}</span>
        <div class="style-cards">
          <button
            v-for="opt in UI_STYLE_OPTIONS"
            :key="opt.value"
            type="button"
            :class="['style-card', { 'is-active': value.uiStyle === opt.value }]"
            :aria-pressed="value.uiStyle === opt.value"
            @click="emit('change', { uiStyle: opt.value })"
          >
            <span :class="['style-thumb', 'style-thumb--lg', `style-thumb--${opt.value}`]" aria-hidden="true">
              <span class="style-thumb-sidebar" />
              <span class="style-thumb-main">
                <span class="style-thumb-bar" />
                <span class="style-thumb-cards">
                  <span class="style-thumb-card is-accent" />
                  <span class="style-thumb-card" />
                </span>
              </span>
            </span>
            <span class="style-card-head">
              <strong>{{ t(opt.labelKey) }}</strong>
              <span v-if="value.uiStyle === opt.value" class="style-card-check" aria-hidden="true">
                <UiIcon name="check" :size="11" />
              </span>
            </span>
            <span class="style-card-desc">{{ t(opt.descKey) }}</span>
          </button>
        </div>
      </div>

      <div class="appearance-settings-row">
        <span class="appearance-field-label">{{ t('appearance.navLayout') }}</span>
        <div class="layout-picker">
          <button
            v-for="opt in NAV_LAYOUT_OPTIONS"
            :key="opt.value"
            type="button"
            :class="['layout-option', 'layout-option--card', { 'is-active': value.navLayout === opt.value }]"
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

      <div class="appearance-settings-row">
        <span class="appearance-field-label">{{ t('appearance.themeMode') }}</span>
        <div class="appearance-segment inline" role="group" :aria-label="t('appearance.themeMode')">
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

      <div class="appearance-settings-row">
        <span class="appearance-field-label">{{ t('appearance.uiDensity') }}</span>
        <div class="appearance-segment inline" role="group" :aria-label="t('appearance.uiDensity')">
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

      <div class="appearance-settings-row">
        <span class="appearance-field-label">{{ t('appearance.accentColor') }}</span>
        <div class="appearance-field-content">
          <div class="color-chips">
            <button
              v-for="opt in ACCENT_COLOR_OPTIONS"
              :key="opt.value"
              type="button"
              :class="['color-chip', { 'is-active': value.color === opt.value }]"
              :aria-pressed="value.color === opt.value"
              @click="emit('change', { color: opt.value })"
            >
              <span class="color-chip-dot" :style="{ background: swatchBackground(opt.value) }" aria-hidden="true" />
              <span>{{ t(opt.labelKey) }}</span>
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
      </div>

      <div class="appearance-settings-row">
        <span class="appearance-field-label">{{ t('appearance.fontFamily') }}</span>
        <AppearanceFontSelector
          :value="value"
          variant="settings"
          :custom-font-requested="customFontRequested"
          @change="emit('change', $event)"
          @update:custom-font-requested="customFontRequested = $event"
        />
      </div>

      <div class="appearance-settings-row">
        <span class="appearance-field-label">{{ t('appearance.fontSize') }}</span>
        <div class="font-size-settings">
          <div class="font-size-presets">
            <button
              v-for="opt in FONT_SIZE_OPTIONS"
              :key="opt.value"
              type="button"
              :class="['font-chip', { 'is-active': value.fontSize === opt.value }]"
              :aria-pressed="value.fontSize === opt.value"
              @click="emit('change', { fontSize: opt.value })"
            >
              <span>{{ t(opt.labelKey) }}</span>
              <small>{{ opt.value }}px</small>
            </button>
          </div>
          <div class="font-size-stepper">
            <button
              type="button"
              class="stepper-btn"
              :disabled="value.fontSize <= MIN_FONT_SIZE"
              :aria-label="t('appearance.decreaseFontSize')"
              @click="adjustFontSize(-1)"
            >
              A-
            </button>
            <span class="stepper-value">{{ value.fontSize }}px</span>
            <button
              type="button"
              class="stepper-btn"
              :disabled="value.fontSize >= MAX_FONT_SIZE"
              :aria-label="t('appearance.increaseFontSize')"
              @click="adjustFontSize(1)"
            >
              A+
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
