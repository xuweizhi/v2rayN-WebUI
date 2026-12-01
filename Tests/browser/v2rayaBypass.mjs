// Exercise optional backend support and recovery after an interrupted response.
import assert from 'node:assert/strict'
import { applicationFixtures } from './applicationFixtures.mjs'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript(() => {
    localStorage.setItem('v2rayn-api-session:' + encodeURIComponent(location.origin), 'fixture-session')
    localStorage.setItem('v2rayn-web-locale', 'en-US')
    window.EventSource = class { addEventListener() {} removeEventListener() {} close() {} }
  })
  const fixture = applicationFixtures()
  let available = false
  let enabled = false
  let writes = 0
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname
    if (path !== '/api/host/v2raya-bypass') {
      return route.fulfill({ json: { success: true, data: fixture[path] ?? [] } })
    }
    if (!available) return route.fulfill({ status: 404, body: '' })
    if (route.request().method() === 'PUT') {
      assert.equal(route.request().headers().authorization, 'Bearer fixture-session')
      assert.deepEqual(route.request().postDataJSON(), { enabled: true })
      enabled = true
      writes++
      return route.abort('failed')
    }
    return route.fulfill({ json: { success: true, data: { enabled } } })
  })
  await page.goto(process.env.WEBUI_URL || 'http://127.0.0.1:5178')
  const heading = page.getByRole('heading', { name: 'Bypass v2rayA on this server' })
  const toggle = page.getByRole('switch', { name: 'Bypass v2rayA on this server' })
  const missing = page.waitForResponse(r => r.url().endsWith('/api/host/v2raya-bypass') && r.status() === 404)
  const settingsTab = page.locator('nav.main-nav').getByRole('button', { name: 'Option Setting', exact: true })
  await settingsTab.click()
  await missing
  assert.equal(await heading.count(), 0)
  available = true
  await page.reload()
  await settingsTab.click()
  await toggle.waitFor()
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  await toggle.click()
  const panel = page.locator('section.settings-subsection').filter({ has: heading })
  await panel.getByRole('alert').waitFor()
  assert.equal(await toggle.count(), 0)
  await panel.getByRole('button', { name: 'Refresh' }).click()
  await toggle.waitFor()
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  assert.equal(writes, 1)
  console.log('Optional bypass support, authenticated PUT and live-state recovery passed.')
} finally {
  await browser.close()
}
