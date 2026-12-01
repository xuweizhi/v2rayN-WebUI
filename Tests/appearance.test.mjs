import assert from 'node:assert/strict'
import test from 'node:test'
import { createSourceHarness } from './helpers/loadSource.mjs'

test('appearance normalization validates all fields, clamps font size, and honors legacy theme key', async (t) => {
  const harness = createSourceHarness()
  t.after(() => harness.dispose())
  const {
    DEFAULT_APPEARANCE,
    DEFAULT_FONT_FAMILY,
    MAX_FONT_SIZE,
    MIN_FONT_SIZE,
    normalizeAppearance,
    normalizeCustomFontPresets,
    normalizeFontStylesheetUrl,
    resolveAccentColors,
    contrastTextColor,
    isDefaultAppearance,
  } = harness.loadSource('Src/Composables/appearance.ts')

  assert.equal(isDefaultAppearance(DEFAULT_APPEARANCE), true)

  const migrated = normalizeAppearance({}, 'light')
  assert.equal(migrated.theme, 'light')
  assert.equal(migrated.uiStyle, 'modern')
  assert.equal(migrated.navLayout, 'topnav')
  assert.equal(migrated.uiDensity, 'comfortable')
  assert.equal(migrated.color, 'blue')
  assert.equal(migrated.fontFamily, DEFAULT_FONT_FAMILY)

  const clampedLow = normalizeAppearance({ fontSize: 4, uiStyle: 'invalid', navLayout: 'bad', color: 'neon' })
  assert.equal(clampedLow.fontSize, MIN_FONT_SIZE)
  assert.equal(clampedLow.uiStyle, 'modern')
  assert.equal(clampedLow.navLayout, 'topnav')
  assert.equal(clampedLow.color, 'blue')

  const clampedHigh = normalizeAppearance({ fontSize: 99, uiStyle: 'cyber', navLayout: 'sidebar', uiDensity: 'compact', sidebarCollapsed: true })
  assert.equal(clampedHigh.fontSize, MAX_FONT_SIZE)
  assert.equal(clampedHigh.uiStyle, 'cyber')
  assert.equal(clampedHigh.navLayout, 'sidebar')
  assert.equal(clampedHigh.uiDensity, 'compact')
  assert.equal(clampedHigh.sidebarCollapsed, true)
  assert.equal(isDefaultAppearance(clampedHigh), false)

  const customColors = resolveAccentColors({ color: 'custom', primaryColor: '#10b981', secondaryColor: '#059669' })
  assert.deepEqual(customColors, { primary: '#10b981', secondary: '#059669' })
  assert.equal(contrastTextColor('#1d6fb8'), '#ffffff')
  assert.equal(contrastTextColor('#facc15'), '#0f172a')

  assert.equal(normalizeFontStylesheetUrl('https://fonts.googleapis.com/css2?family=Inter'), 'https://fonts.googleapis.com/css2?family=Inter')
  assert.equal(normalizeFontStylesheetUrl('/fonts/local.css'), '/fonts/local.css')
  assert.equal(normalizeFontStylesheetUrl('//evil.example/a.css'), undefined)
  assert.equal(normalizeFontStylesheetUrl('javascript:alert(1)'), undefined)

  const presets = normalizeCustomFontPresets([
    { id: 'p1', label: 'WenKai', fontFamily: '"LXGW WenKai", serif', stylesheetUrl: 'https://example.com/wenkai.css' },
    { id: 'p1', label: 'DuplicateFamily', fontFamily: '"LXGW WenKai", serif' },
    { id: 'p2', label: 'BadUrl', fontFamily: 'Georgia, serif', stylesheetUrl: 'javascript:bad' },
    { id: 'p3', label: '', fontFamily: 'sans-serif' },
  ])
  assert.equal(presets.length, 2)
  assert.equal(presets[0].stylesheetUrl, 'https://example.com/wenkai.css')
  assert.equal(presets[1].stylesheetUrl, undefined)
})

test('applyAppearanceToDocument writes attributes, CSS custom properties, and syncs custom font stylesheets', async (t) => {
  const harness = createSourceHarness()
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const props = new Map()
  const links = []
  globalThis.document = {
    documentElement: {
      dataset: {},
      style: {
        colorScheme: '',
        setProperty(name, value) { props.set(name, value) },
      },
    },
    head: {
      querySelectorAll() { return [...links] },
      appendChild(el) { links.push(el) },
    },
    createElement(tag) {
      return {
        tag,
        rel: '',
        href: '',
        dataset: {},
        getAttribute(name) { return name === 'data-v2rayn-font-href' ? this.dataset.v2raynFontHref : null },
        remove() {
          const idx = links.indexOf(this)
          if (idx >= 0) links.splice(idx, 1)
        },
      }
    },
  }
  globalThis.window = { matchMedia: () => ({ matches: false }) }
  t.after(async () => {
    await harness.dispose()
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  })

  const { DEFAULT_APPEARANCE, applyAppearanceToDocument } = harness.loadSource('Src/Composables/appearance.ts')
  applyAppearanceToDocument({
    ...DEFAULT_APPEARANCE,
    theme: 'system',
    uiStyle: 'glass',
    navLayout: 'sidebar',
    uiDensity: 'compact',
    color: 'purple',
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 16,
    sidebarCollapsed: true,
    customFontPresets: [
      { id: 'f1', label: 'Custom', fontFamily: '"CustomFont", sans-serif', stylesheetUrl: '/custom.css' },
    ],
  }, true)

  assert.equal(document.documentElement.dataset.theme, 'dark')
  assert.equal(document.documentElement.dataset.resolvedTheme, 'dark')
  assert.equal(document.documentElement.dataset.themeMode, 'system')
  assert.equal(document.documentElement.dataset.uiStyle, 'glass')
  assert.equal(document.documentElement.dataset.navLayout, 'sidebar')
  assert.equal(document.documentElement.dataset.uiDensity, 'compact')
  assert.equal(document.documentElement.dataset.sidebarCollapsed, '1')
  assert.equal(document.documentElement.style.colorScheme, 'dark')
  assert.equal(props.get('--accent-primary'), '#7c3aed')
  assert.equal(props.get('--font-sans'), '"JetBrains Mono", monospace')
  assert.equal(props.get('--font-size-base'), '16px')
  assert.equal(props.get('--font-scale'), (16 / 13).toFixed(4))
  assert.equal(links.length, 1)
  assert.equal(links[0].href, '/custom.css')

  applyAppearanceToDocument({ ...DEFAULT_APPEARANCE, theme: 'light', customFontPresets: [] }, true)
  assert.equal(document.documentElement.dataset.theme, 'light')
  assert.equal(links.length, 0)
})

test('useAppearance persists updates, reacts to system theme changes, and resets while keeping custom font presets', async (t) => {
  const harness = createSourceHarness()
  const previous = {
    localStorage: globalThis.localStorage,
    window: globalThis.window,
    document: globalThis.document,
  }
  const store = new Map()
  let mediaListener = null
  const media = {
    matches: false,
    addEventListener(_type, fn) { mediaListener = fn },
    removeEventListener(_type, fn) { if (mediaListener === fn) mediaListener = null },
  }
  const props = new Map()
  globalThis.localStorage = {
    getItem(k) { return store.has(k) ? store.get(k) : null },
    setItem(k, v) { store.set(k, String(v)) },
  }
  globalThis.window = { matchMedia: () => media }
  globalThis.document = {
    documentElement: {
      dataset: {},
      style: { colorScheme: '', setProperty(k, v) { props.set(k, v) } },
    },
  }
  t.after(async () => {
    await harness.dispose()
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete globalThis[k]
      else globalThis[k] = v
    }
  })

  const { useAppearance } = harness.loadSource('Src/Composables/useAppearance.ts')
  const appearance = harness.setup(() => useAppearance())
  for (const hook of harness.mounted) await hook()

  assert.equal(appearance.resolvedTheme.value, 'light')
  assert.equal(appearance.isDefault.value, true)

  media.matches = true
  mediaListener?.({ matches: true })
  assert.equal(appearance.resolvedTheme.value, 'dark')
  assert.equal(document.documentElement.dataset.theme, 'dark')

  appearance.update({
    theme: 'light',
    uiStyle: 'cyber',
    fontSize: 15,
    navLayout: 'sidebar',
    customFontPresets: [{ id: 'custom-font-1', label: 'MyFont', fontFamily: '"MyFont", sans-serif' }],
  })
  assert.equal(appearance.isDefault.value, false)
  assert.equal(store.get('v2rayn-web-theme'), 'light')
  assert.equal(JSON.parse(store.get('v2rayn-web-appearance')).uiStyle, 'cyber')
  assert.equal(props.get('--font-size-base'), '15px')

  appearance.toggleSidebar()
  assert.equal(appearance.settings.value.sidebarCollapsed, true)

  appearance.reset()
  assert.equal(appearance.isDefault.value, true)
  assert.equal(appearance.settings.value.uiStyle, 'modern')
  assert.equal(appearance.settings.value.customFontPresets.length, 1)
})
