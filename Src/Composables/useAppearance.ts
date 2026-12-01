import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  DEFAULT_APPEARANCE,
  applyAppearanceToDocument,
  isDefaultAppearance,
  loadAppearance,
  normalizeAppearance,
  saveAppearance,
  type AppearanceChangeOptions,
  type AppearanceSettings,
  type ResolvedTheme,
  type ThemeMode,
} from './appearance'

export function useAppearance() {
  const settings = ref<AppearanceSettings>(loadAppearance())
  const mediaQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  const systemDark = ref(Boolean(mediaQuery?.matches))

  const resolvedTheme = computed<ResolvedTheme>(() =>
    settings.value.theme === 'system'
      ? (systemDark.value ? 'dark' : 'light')
      : settings.value.theme,
  )
  const themePreference = computed<ThemeMode>(() => settings.value.theme)
  const isDefault = computed(() => isDefaultAppearance(settings.value))

  function apply(options?: AppearanceChangeOptions) {
    applyAppearanceToDocument(settings.value, systemDark.value, options)
  }

  function update(patch: Partial<AppearanceSettings>, options?: AppearanceChangeOptions) {
    settings.value = normalizeAppearance({ ...settings.value, ...patch }, settings.value.theme)
    saveAppearance(settings.value)
    apply(options)
  }

  function setTheme(value: unknown, options?: AppearanceChangeOptions) {
    if (value !== 'system' && value !== 'light' && value !== 'dark') return
    update({ theme: value }, options)
  }

  function reset() {
    settings.value = normalizeAppearance({
      ...DEFAULT_APPEARANCE,
      sidebarCollapsed: settings.value.sidebarCollapsed,
      customFontPresets: settings.value.customFontPresets,
    })
    saveAppearance(settings.value)
    apply()
  }

  function toggleSidebar() {
    update({ sidebarCollapsed: !settings.value.sidebarCollapsed })
  }

  function onSystemThemeChanged(event?: MediaQueryListEvent) {
    systemDark.value = event ? event.matches : Boolean(mediaQuery?.matches)
    if (settings.value.theme === 'system') apply()
  }

  apply()

  onMounted(() => {
    mediaQuery?.addEventListener?.('change', onSystemThemeChanged)
  })
  onUnmounted(() => {
    mediaQuery?.removeEventListener?.('change', onSystemThemeChanged)
  })

  return {
    settings,
    themePreference,
    resolvedTheme,
    isDefault,
    update,
    setTheme,
    reset,
    toggleSidebar,
  }
}
