import test from 'node:test'
import assert from 'node:assert/strict'
import { createSourceHarness } from './helpers/loadSource.mjs'

function fixture(t, onUnauthorized = () => {}) {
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
  const api = ui.decorate(useApi({ getToken: () => 'test', onUnauthorized, translateKey: String }))
  return { harness, ui, api }
}

test('background reads retry once without publishing a second page error or replaying writes', async t => {
  const { ui, api } = fixture(t)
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

test('a saved node gets one specific warning when a follow-up read fails', async t => {
  let expired = 0
  const { harness, api, ui } = fixture(t, () => { expired++ })
  const { useRuntime } = harness.loadSource('Src/Composables/useRuntime.ts')
  const { useProfiles } = harness.loadSource('Src/Composables/useProfiles.ts')
  const notices = []
  const errors = []
  const services = {
    ...api, t: (key, params) => params?.target ? [key, params.target] : key,
    showNotice: (message, kind = 'success') => notices.push({ message, kind }),
    showError: error => errors.push(error),
  }
  const profiles = useProfiles({ ...services, ...useRuntime(services), contextMenu: harness.vue.ref(null) })
  profiles.nodesPageState.filter = 'private'
  for (const [failure, status, target] of [
    ['GET /api/profiles?filter=private', 503, 'refresh.nodes'],
    ['GET /api/profile-groups', 502, 'refresh.groups'],
    ['GET /api/status', 500, 'refresh.status'],
    ['GET /api/operations', 503, 'refresh.operations'],
    ['GET /api/profiles?filter=private', 200, 'refresh.nodes'], // API rejection
    ['GET /api/status', 401],
    ['POST /api/profiles', 503],
    [null],
  ]) {
    notices.length = errors.length = 0
    const calls = []
    globalThis.fetch = async (path, init) => {
      const call = (init.method || 'GET') + ' ' + path
      calls.push(call)
      if (call === failure) return Response.json({ success: false, code: 'rejected' }, { status })
      return Response.json({ success: true, data: [] })
    }
    await profiles.nodesPageActions.openAddProfile()
    await profiles.profileModalActions.saveProfile()
    assert.equal(calls.filter(call => call === 'POST /api/profiles').length, 1)
    if (failure) assert.equal(calls.filter(call => call === failure).length, 1)
    assert.equal(profiles.showProfileForm.value, failure === 'POST /api/profiles')
    if (target) {
      assert.deepEqual(notices, [{ message: ['refresh.afterSave', target], kind: 'warning' }])
      assert.deepEqual(errors, [])
      assert.equal(ui.state('nodes').error, '')
    } else if (failure) {
      assert.deepEqual(notices, [])
      assert.equal(errors.length, 1)
      assert.equal(errors[0].status, status)
      assert.equal(errors[0].refreshTarget, undefined)
    } else {
      assert.deepEqual(notices, [{ message: 'profiles.saved', kind: 'success' }])
      assert.deepEqual(errors, [])
    }
  }
  assert.equal(expired, 1)
})
