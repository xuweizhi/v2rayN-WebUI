export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'
export type UiStyle = 'modern' | 'glass' | 'minimal' | 'cyber'
export type NavLayout = 'topnav' | 'sidebar'
export type UiDensity = 'comfortable' | 'compact'
export type AccentColor = 'blue' | 'emerald' | 'indigo' | 'cyan' | 'purple' | 'rose' | 'amber' | 'custom'

export interface CustomFontPreset {
  id: string
  label: string
  fontFamily: string
  stylesheetUrl?: string
}

export interface AppearanceSettings {
  theme: ThemeMode
  uiStyle: UiStyle
  navLayout: NavLayout
  uiDensity: UiDensity
  color: AccentColor
  primaryColor: string
  secondaryColor: string
  fontFamily: string
  fontSize: number
  sidebarCollapsed: boolean
  customFontPresets: CustomFontPreset[]
}

export interface AppearanceChangeOptions {
  animateTheme?: boolean
  origin?: { x: number; y: number }
}

export const APPEARANCE_STORAGE_KEY = 'v2rayn-web-appearance'
export const LEGACY_THEME_STORAGE_KEY = 'v2rayn-web-theme'

export const DEFAULT_FONT_FAMILY =
  '"Segoe UI", "Microsoft YaHei UI", "Noto Sans CJK SC", sans-serif'

export const DEFAULT_FONT_SIZE = 13
export const MIN_FONT_SIZE = 11
export const MAX_FONT_SIZE = 20
export const MAX_CUSTOM_FONT_PRESETS = 20

export const THEME_OPTIONS: ReadonlyArray<{ value: ThemeMode; labelKey: string }> = [
  { value: 'light', labelKey: 'theme.light' },
  { value: 'dark', labelKey: 'theme.dark' },
  { value: 'system', labelKey: 'theme.system' },
]

export const UI_STYLE_OPTIONS: ReadonlyArray<{
  value: UiStyle
  labelKey: string
  descKey: string
}> = [
  { value: 'modern', labelKey: 'appearance.styles.modern', descKey: 'appearance.styles.modernDesc' },
  { value: 'glass', labelKey: 'appearance.styles.glass', descKey: 'appearance.styles.glassDesc' },
  { value: 'minimal', labelKey: 'appearance.styles.minimal', descKey: 'appearance.styles.minimalDesc' },
  { value: 'cyber', labelKey: 'appearance.styles.cyber', descKey: 'appearance.styles.cyberDesc' },
]

export const NAV_LAYOUT_OPTIONS: ReadonlyArray<{ value: NavLayout; labelKey: string }> = [
  { value: 'topnav', labelKey: 'appearance.layouts.topnav' },
  { value: 'sidebar', labelKey: 'appearance.layouts.sidebar' },
]

export const UI_DENSITY_OPTIONS: ReadonlyArray<{ value: UiDensity; labelKey: string }> = [
  { value: 'comfortable', labelKey: 'appearance.densities.comfortable' },
  { value: 'compact', labelKey: 'appearance.densities.compact' },
]

export const ACCENT_PALETTES: Record<AccentColor, { primary: string; secondary: string }> = {
  blue: { primary: '#1d6fb8', secondary: '#155896' },
  emerald: { primary: '#117653', secondary: '#0f6445' },
  indigo: { primary: '#4f46e5', secondary: '#4338ca' },
  cyan: { primary: '#0e7490', secondary: '#155e75' },
  purple: { primary: '#7c3aed', secondary: '#6d28d9' },
  rose: { primary: '#be123c', secondary: '#9f1239' },
  amber: { primary: '#b45309', secondary: '#92400e' },
  custom: { primary: '#1d6fb8', secondary: '#155896' },
}

export const ACCENT_COLOR_OPTIONS: ReadonlyArray<{ value: AccentColor; labelKey: string }> = [
  { value: 'blue', labelKey: 'appearance.colors.blue' },
  { value: 'emerald', labelKey: 'appearance.colors.emerald' },
  { value: 'indigo', labelKey: 'appearance.colors.indigo' },
  { value: 'cyan', labelKey: 'appearance.colors.cyan' },
  { value: 'purple', labelKey: 'appearance.colors.purple' },
  { value: 'rose', labelKey: 'appearance.colors.rose' },
  { value: 'amber', labelKey: 'appearance.colors.amber' },
  { value: 'custom', labelKey: 'appearance.colors.custom' },
]

export const FONT_PRESET_OPTIONS: ReadonlyArray<{
  key: string
  labelKey: string
  value: string
}> = [
  {
    key: 'system',
    labelKey: 'appearance.fonts.system',
    value: DEFAULT_FONT_FAMILY,
  },
  {
    key: 'modern',
    labelKey: 'appearance.fonts.modern',
    value:
      '"Inter", "SF Pro Text", "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Segoe UI", sans-serif',
  },
  {
    key: 'rounded',
    labelKey: 'appearance.fonts.rounded',
    value:
      '"SF Pro Rounded", "Quicksand", "Hiragino Maru Gothic ProN", "YouYuan", "PingFang SC", "Noto Sans SC", ui-rounded, sans-serif',
  },
  {
    key: 'serif',
    labelKey: 'appearance.fonts.serif',
    value:
      '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, "Times New Roman", serif',
  },
  {
    key: 'mono',
    labelKey: 'appearance.fonts.mono',
    value:
      '"JetBrains Mono", "Fira Code", "Cascadia Code", "Sarasa Mono SC", "SF Mono", Consolas, ui-monospace, monospace',
  },
]

export const FONT_SIZE_OPTIONS: ReadonlyArray<{ labelKey: string; value: number }> = [
  { labelKey: 'appearance.fontSizes.small', value: 12 },
  { labelKey: 'appearance.fontSizes.standard', value: 13 },
  { labelKey: 'appearance.fontSizes.large', value: 15 },
  { labelKey: 'appearance.fontSizes.xlarge', value: 17 },
]

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'system',
  uiStyle: 'modern',
  navLayout: 'topnav',
  uiDensity: 'comfortable',
  color: 'blue',
  primaryColor: ACCENT_PALETTES.blue.primary,
  secondaryColor: ACCENT_PALETTES.blue.secondary,
  fontFamily: DEFAULT_FONT_FAMILY,
  fontSize: DEFAULT_FONT_SIZE,
  sidebarCollapsed: false,
  customFontPresets: [],
}

const VALID_THEMES = new Set<string>(['system', 'light', 'dark'])
const VALID_STYLES = new Set<string>(['modern', 'glass', 'minimal', 'cyber'])
const VALID_LAYOUTS = new Set<string>(['topnav', 'sidebar'])
const VALID_DENSITIES = new Set<string>(['comfortable', 'compact'])
const VALID_COLORS = new Set<string>(Object.keys(ACCENT_PALETTES))
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i

export function normalizeFontStylesheetUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString()
  } catch {
    return undefined
  }
  return undefined
}

export function normalizeCustomFontPresets(raw: unknown): CustomFontPreset[] {
  if (!Array.isArray(raw)) return []
  const seenIds = new Set<string>()
  const seenFamilies = new Set<string>()
  const result: CustomFontPreset[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const record = entry as Record<string, unknown>
    const label = typeof record.label === 'string' ? record.label.trim().slice(0, 32) : ''
    const fontFamily = typeof record.fontFamily === 'string' ? record.fontFamily.trim().slice(0, 240) : ''
    if (!label || !fontFamily || seenFamilies.has(fontFamily)) continue
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 48) : `font-${result.length + 1}`
    while (seenIds.has(id)) id = `${id}-${result.length + 1}`
    seenIds.add(id)
    seenFamilies.add(fontFamily)
    const stylesheetUrl = normalizeFontStylesheetUrl(record.stylesheetUrl)
    result.push(stylesheetUrl ? { id, label, fontFamily, stylesheetUrl } : { id, label, fontFamily })
    if (result.length >= MAX_CUSTOM_FONT_PRESETS) break
  }
  return result
}

export function createCustomFontPresetId(existing: CustomFontPreset[]): string {
  const taken = new Set(existing.map((item) => item.id))
  let index = existing.length + 1
  while (taken.has(`custom-font-${index}`)) index += 1
  return `custom-font-${index}`
}

export function normalizeFontSize(value: unknown): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return DEFAULT_FONT_SIZE
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(parsed)))
}

function normalizeHexColor(value: unknown, fallback: string): string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim()) ? value.trim().toLowerCase() : fallback
}

export function normalizeAppearance(raw: unknown, legacyTheme?: string | null): AppearanceSettings {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const rawTheme =
    typeof input.theme === 'string' && VALID_THEMES.has(input.theme)
      ? (input.theme as ThemeMode)
      : legacyTheme && VALID_THEMES.has(legacyTheme)
        ? (legacyTheme as ThemeMode)
        : DEFAULT_APPEARANCE.theme

  const fontFamily =
    typeof input.fontFamily === 'string' && input.fontFamily.trim()
      ? input.fontFamily.trim().slice(0, 240)
      : DEFAULT_FONT_FAMILY

  return {
    theme: rawTheme,
    uiStyle: typeof input.uiStyle === 'string' && VALID_STYLES.has(input.uiStyle)
      ? (input.uiStyle as UiStyle)
      : DEFAULT_APPEARANCE.uiStyle,
    navLayout: typeof input.navLayout === 'string' && VALID_LAYOUTS.has(input.navLayout)
      ? (input.navLayout as NavLayout)
      : DEFAULT_APPEARANCE.navLayout,
    uiDensity: typeof input.uiDensity === 'string' && VALID_DENSITIES.has(input.uiDensity)
      ? (input.uiDensity as UiDensity)
      : DEFAULT_APPEARANCE.uiDensity,
    color: typeof input.color === 'string' && VALID_COLORS.has(input.color)
      ? (input.color as AccentColor)
      : DEFAULT_APPEARANCE.color,
    primaryColor: normalizeHexColor(input.primaryColor, DEFAULT_APPEARANCE.primaryColor),
    secondaryColor: normalizeHexColor(input.secondaryColor, DEFAULT_APPEARANCE.secondaryColor),
    fontFamily,
    fontSize: normalizeFontSize(input.fontSize),
    sidebarCollapsed: Boolean(input.sidebarCollapsed),
    customFontPresets: normalizeCustomFontPresets(input.customFontPresets),
  }
}

export function resolveAccentColors(settings: Pick<AppearanceSettings, 'color' | 'primaryColor' | 'secondaryColor'>) {
  if (settings.color === 'custom') {
    return {
      primary: normalizeHexColor(settings.primaryColor, ACCENT_PALETTES.blue.primary),
      secondary: normalizeHexColor(settings.secondaryColor, ACCENT_PALETTES.blue.secondary),
    }
  }
  return ACCENT_PALETTES[settings.color] ?? ACCENT_PALETTES.blue
}

function linearChannel(channel: number) {
  const srgb = channel / 255
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
}

export function contrastTextColor(hex: string): '#ffffff' | '#0f172a' {
  const clean = normalizeHexColor(hex, '#1d6fb8')
  const r = linearChannel(parseInt(clean.slice(1, 3), 16))
  const g = linearChannel(parseInt(clean.slice(3, 5), 16))
  const b = linearChannel(parseInt(clean.slice(5, 7), 16))
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const whiteContrast = 1.05 / (lum + 0.05)
  const darkContrast = (lum + 0.05) / 0.065
  return whiteContrast >= darkContrast ? '#ffffff' : '#0f172a'
}

export function swatchBackground(color: AccentColor): string {
  if (color === 'custom') {
    return 'conic-gradient(#f43f5e, #f59e0b, #10b981, #06b6d4, #6366f1, #ec4899, #f43f5e)'
  }
  const palette = ACCENT_PALETTES[color] ?? ACCENT_PALETTES.blue
  return `linear-gradient(135deg, ${palette.primary}, ${palette.secondary})`
}

export function isDefaultAppearance(settings: AppearanceSettings): boolean {
  return (
    settings.theme === DEFAULT_APPEARANCE.theme &&
    settings.uiStyle === DEFAULT_APPEARANCE.uiStyle &&
    settings.navLayout === DEFAULT_APPEARANCE.navLayout &&
    settings.uiDensity === DEFAULT_APPEARANCE.uiDensity &&
    settings.color === DEFAULT_APPEARANCE.color &&
    settings.fontFamily === DEFAULT_APPEARANCE.fontFamily &&
    settings.fontSize === DEFAULT_APPEARANCE.fontSize
  )
}

export function loadAppearance(): AppearanceSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_APPEARANCE, customFontPresets: [] }
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY)
    const legacyTheme = localStorage.getItem(LEGACY_THEME_STORAGE_KEY)
    if (!raw) return normalizeAppearance({}, legacyTheme)
    return normalizeAppearance(JSON.parse(raw), legacyTheme)
  } catch {
    return { ...DEFAULT_APPEARANCE, customFontPresets: [] }
  }
}

export function saveAppearance(settings: AppearanceSettings): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(settings))
    localStorage.setItem(LEGACY_THEME_STORAGE_KEY, settings.theme)
  } catch {
    // Keep appearance switching functional when browser storage is blocked.
  }
}

export function syncCustomFontStylesheets(presets: CustomFontPreset[]): void {
  if (typeof document === 'undefined' || !document.head || typeof document.head.querySelectorAll !== 'function') return
  const desired = new Set(
    presets
      .map((item) => normalizeFontStylesheetUrl(item.stylesheetUrl))
      .filter((url): url is string => Boolean(url)),
  )
  const existing = document.head.querySelectorAll<HTMLLinkElement>('link[data-v2rayn-font-css="1"]')
  const present = new Set<string>()
  existing.forEach((link) => {
    const href = link.getAttribute('data-v2rayn-font-href') ?? link.href
    if (!desired.has(href)) link.remove()
    else present.add(href)
  })
  desired.forEach((href) => {
    if (present.has(href)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.v2raynFontCss = '1'
    link.dataset.v2raynFontHref = href
    document.head.appendChild(link)
  })
}

export function applyAppearanceToDocument(
  settings: AppearanceSettings,
  prefersDark: boolean,
  options?: AppearanceChangeOptions,
): void {
  if (typeof document === 'undefined' || !document.documentElement) return
  const root = document.documentElement
  const resolvedTheme: ResolvedTheme =
    settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : settings.theme
  const previousResolved = root.dataset?.resolvedTheme ?? root.dataset?.theme
  const { primary, secondary } = resolveAccentColors(settings)
  const size = normalizeFontSize(settings.fontSize)

  const setVar = (name: string, value: string) => {
    if (typeof root.style?.setProperty === 'function') root.style.setProperty(name, value)
  }

  const commit = () => {
    if (root.dataset) {
      root.dataset.theme = resolvedTheme
      root.dataset.resolvedTheme = resolvedTheme
      root.dataset.themeMode = settings.theme
      root.dataset.uiStyle = settings.uiStyle
      root.dataset.uiDensity = settings.uiDensity
      root.dataset.navLayout = settings.navLayout
      root.dataset.sidebarCollapsed = settings.sidebarCollapsed ? '1' : '0'
    }
    if (root.style) root.style.colorScheme = resolvedTheme
    setVar('--accent-primary', primary)
    setVar('--accent-secondary', secondary)
    setVar('--accent-on', contrastTextColor(primary))
    setVar('--font-sans', settings.fontFamily.trim() || DEFAULT_FONT_FAMILY)
    setVar('--font-size-base', `${size}px`)
    setVar('--font-scale', (size / DEFAULT_FONT_SIZE).toFixed(4))
    syncCustomFontStylesheets(settings.customFontPresets)
  }

  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => unknown
  }
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (
    options?.animateTheme &&
    previousResolved &&
    previousResolved !== resolvedTheme &&
    typeof doc.startViewTransition === 'function' &&
    !reducedMotion
  ) {
    if (options.origin) {
      setVar('--transition-x', `${Math.round(options.origin.x)}px`)
      setVar('--transition-y', `${Math.round(options.origin.y)}px`)
    }
    doc.startViewTransition(commit)
    return
  }

  commit()
}
