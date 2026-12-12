import test from 'node:test'
import assert from 'node:assert/strict'
import { createSourceHarness } from './helpers/loadSource.mjs'

test('background reads retry once without publishing a second page error or replaying writes', async t => {
  const harness = createSourceHarness()
  const previous = globalThis.fetch
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {} })
  t.after(async () => {
    globalThis.fetch = previous
    await harness.dispose()
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  })
  const { useApi } = harness.loadSource('Src/Composables/useApi.ts')
  const { useUiRequests } = harness.loadSource('Src/UI/useUiRequests.ts')
  const ui = useUiRequests(async () => true)
  const api = ui.decorate(useApi({ getToken: () => 'test', onUnauthorized() {}, translateKey: String }))
  let calls = 0
  globalThis.fetch = async () => {
    calls++
    if (calls === 2) return Response.json({ success: true, data: [] })
    throw new TypeError('Failed to fetch')
  }
  const state = ui.state('nodes')
  state.error = 'foreground'
  const path = '/api/profiles?subscriptionId=example'
  await api.data(path, { managedRefresh: true })
  assert.equal(calls, 2)
  await assert.rejects(api.data(path, { managedRefresh: true }), { refreshTarget: 'refresh.nodes' })
  assert.equal(calls, 4)
  assert.equal(state.error, 'foreground')
  await assert.rejects(api.request('/api/profiles', { method: 'POST', managedRefresh: true }))
  assert.equal(calls, 5)
  assert.notEqual(state.error, 'foreground')
  await assert.rejects(api.data(path))
  assert.equal(calls, 6)
  assert.ok(state.error)
})
