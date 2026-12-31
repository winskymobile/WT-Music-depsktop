// Run with Node 22.6+ using node --experimental-strip-types --test test/search-request.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { requestSearch } from '../src/renderer/store/search/request.ts'

globalThis.window = { i18n: { t: key => key } }

const createState = () => ({ key: null, list: [], total: 0, noItemLabel: '' })
const offline = async() => { throw new Error('offline') }
function search(state, key, fetchSource, sources = ['kw']) {
  return requestSearch(state, key, sources, fetchSource, results => {
    state.list = results.flat()
    state.total = state.list.length
    return state.list
  })
}

test('all sources fail, then retry with the original key', async() => {
  const state = createState()
  await search(state, '2__all__abc', offline, ['kw', 'kg'])
  assert.equal(state.failed, true)
  assert.equal(state.noItemLabel, 'lx_ui_search_failed')
  await search(state, state.key, async() => ['result'])
  assert.equal(state.failed, false)
  assert.deepEqual(state.list, ['result'])
  assert.equal(state.noItemLabel, '')
})

test('an empty response is distinct from a network failure', async() => {
  const state = createState()
  await search(state, 'empty', async() => [])
  assert.equal(state.failed, false)
  assert.equal(state.noItemLabel, 'lx_ui_search_empty')
})

test('keep results from available sources', async() => {
  const state = createState()
  await search(state, 'some', async id => id === 'kg' ? offline() : ['ok'], ['kw', 'kg'])
  assert.deepEqual(state.list, ['ok'])
  assert.equal(state.failed, false)
})

test('an older failure cannot erase newer results even for the same query', async() => {
  const state = createState()
  const old = Promise.withResolvers()
  const first = search(state, 'A', () => old.promise)
  await search(state, 'B', async() => ['B'])
  await search(state, 'A', async() => ['new A'])
  old.reject(new Error('timeout'))
  await first
  assert.deepEqual(state.list, ['new A'])
  assert.equal(state.failed, false)
})

test('clearing the query ignores late responses', async() => {
  const state = createState()
  const old = Promise.withResolvers()
  const first = search(state, 'A', () => old.promise)
  Object.assign(state, createState())
  old.resolve(['late'])
  await first
  assert.deepEqual(state.list, [])
  assert.equal(state.noItemLabel, '')
})

test('a stalled source times out without hiding results from other sources', async() => {
  const state = createState()
  const stalled = new Promise(() => {})
  const fetch = async source => source === 'kw' ? stalled : ['track']
  await requestSearch(state, 'first', ['kw'], fetch, results => results.flat(), 10)
  assert.equal(state.failed, true)
  const result = await requestSearch(state, 'first', ['kw', 'kg'], fetch, results => results.flat(), 10)
  assert.deepEqual(result, ['track'])
  assert.equal(state.failed, false)
})
