const test = require('node:test')
const assert = require('node:assert/strict')
const load = require('./load-module.cjs')
const repo = require('../src/common/releaseRepo.json')
const release = load('common/release', { './releaseRepo.json': repo })

test('WT Music release links and package metadata agree', () => {
  assert.equal(release.latestReleaseApi, 'https://api.github.com/repos/winskymobile/WT-Music-depsktop/releases/latest')
  assert.equal(release.releasesUrl, 'https://github.com/winskymobile/WT-Music-depsktop/releases')
  assert.equal(require('../package.json').repository.url, 'git+' + release.projectUrl + '.git')
})
test('only stable tags are accepted', () => {
  assert.equal(release.readRelease({ tag_name: 'v1.0.1', body: null }).version, '1.0.1')
  for (const item of [{ tag_name: 'v1.0.1-beta' }, { tag_name: 'v3.0.0', draft: true }, { tag_name: 'v3.0.0', prerelease: true }, {}]) {
    assert.throws(() => release.readRelease(item))
  }
})

async function check(status, tag, redirect) {
  const handlers = {}
  const events = { update_check: 'check', update_error: 'error', update_available: 'new', update_not_available: 'current' }
  let requested
  let resolve
  const result = new Promise(done => { resolve = done })
  const init = load('main/modules/winMain/autoUpdate', {
    electron: {
      app: { getVersion: () => '1.0.0' },
      net: { request: opts => {
        assert.equal(opts.url, release.releasesUrl + '/latest')
        const req = new (require('node:events').EventEmitter)()
        req.abort = () => {}
        req.end = () => req.emit('redirect', 302, 'HEAD', redirect || 'https://example.org/releases')
        return req
      }, fetch: async url => {
        requested = url
        return { status, ok: status === 200, json: async () => ({ tag_name: tag, body: 'notes' }) }
      } },
    },
    'electron-updater': { autoUpdater: {} },
    '@common/utils': { log: { warn() {} }, compareVer: (a, b) => a.localeCompare(b, 'en', { numeric: true }) },
    '@common/mainIpc': { mainOn: (key, fn) => { handlers[key] = fn } },
    '@common/ipcNames': { WIN_MAIN_RENDERER_EVENT_NAME: events },
    '@common/release': { ...release, manualUpdates: true },
    '@common/releaseRepo.json': repo,
    './index': { isExistWindow: () => true, sendEvent: (type, info) => resolve([type, info]) },
  }).default
  init()
  handlers.check()
  const response = await result
  assert.equal(requested, release.latestReleaseApi)
  return response
}
test('macOS distinguishes missing releases from network errors', async () => {
  assert.deepEqual(await check(404), ['error', 'no-release'])
  assert.deepEqual(await check(403), ['error', 'unavailable'])
})
test('macOS offers manual downloads only for newer versions', async () => {
  assert.deepEqual(await check(200, 'v1.1.0'), ['new', { manual: true, version: '1.1.0', releaseNotes: 'notes' }])
  assert.equal((await check(200, '1.0.0'))[0], 'current')
  assert.equal((await check(200, 'v0.9.0'))[0], 'current')
})

test('rate limit fallback only recognizes redirects in the same repository', async () => {
  assert.deepEqual(await check(403, null, release.releasesUrl), ['error', 'no-release'])
  assert.equal((await check(429, null, release.releasesUrl + '/tag/v1.1.1'))[0], 'new')
  assert.equal((await check(403, null, release.releasesUrl + '/tag/v1.2.0-beta'))[1], 'unavailable')
})

test('release metadata matches the app version and lockfile', async () => {
  const { version } = require('../package.json')
  const lock = require('../package-lock.json')
  const { parseChangelog } = await import('../publish/utils/parseChangelog.js')
  const text = require('node:fs').readFileSync(require.resolve('../CHANGELOG.md'), 'utf8')
  assert.equal(lock.version, version)
  assert.equal(lock.packages[''].version, version)
  assert.equal(require('../publish/version.json').version, version)
  assert.equal((await parseChangelog(text))[0].version, version)
})
