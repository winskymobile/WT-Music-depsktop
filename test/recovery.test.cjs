// node --test test/recovery.test.cjs
const assert = require('node:assert/strict')
const test = require('node:test')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const os = require('node:os')
const load = require('./load-module.cjs')

const common = { '@common/utils': { log: console, sizeFormate: String } }
const io = load('common/utils/nodejs', common)
function directory(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-recovery-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('backup round-trip and failed replacement preserve the original playlist', async t => {
  const dir = directory(t)
  const file = path.join(dir, 'backup.lxmc')
  const data = { type: 'allData_v2', setting: {}, playList: [{ id: 'qa', list: ['二', '一'] }] }
  await io.saveLxConfigFile(file, data)
  t.mock.method(fs.promises, 'rename', async() => { throw new Error('disk full') })
  await assert.rejects(io.saveLxConfigFile(file, {}), /disk full/)
  assert.deepEqual(await io.readLxConfigFile(file), data)
  assert.deepEqual(fs.readdirSync(dir), ['backup.lxmc'])
})

for (const kind of ['list', 'dislike']) {
  test(kind + ' sync releases listeners on cancel and can reconnect', async() => {
    let select, close
    const handler = load('main/modules/sync/client/modules/' + kind + '/handler', {
      '@main/modules/sync/listEvent': {}, '@main/modules/sync/dislikeEvent': {},
      '@common/utils/nodejs': io, '@main/modules/sync/log': {}, './localEvent': {},
      '@main/modules/winMain': {
        sendSelectMode(name, type, cb) { select = cb },
        removeSelectModeListener() { select = null },
        sendCloseSelectMode() {},
      },
    }).default
    const socket = {
      data: { keyInfo: { serverName: 'test' } },
      onClose(cb) { close = cb; return () => { close = null } },
    }
    const sync = () => handler[kind + '_sync_get_sync_mode'](socket)
    const first = sync()
    select(null)
    await assert.rejects(first, /cancel/)
    assert.equal(close, null)
    const second = sync()
    close(new Error('disconnected'))
    await assert.rejects(second, /disconnected/)
    assert.equal(select, null)
    const third = sync()
    select('merge')
    assert.equal(await third, 'merge')
    assert.equal(close, null)
  })
}

const base = 'common/utils/download/'
const deps = { ...common, './util': load(base + 'util'), './request': load(base + 'request') }
deps['./Downloader'] = load(base + 'Downloader', deps)
const worker = load('renderer/worker/download/download', {
  '@common/utils/download': load(base + 'index', deps),
  '@common/utils/nodejs': io, '@common/constants': { DOWNLOAD_STATUS: { COMPLETED: 'done' } }, './utils': {},
})

const content = Buffer.from('0123456789abcdefghijklmnopqrstuvwxyz')
async function transfer(t, respond, skip = true) {
  const dir = directory(t)
  const filePath = path.join(dir, 'track.wav')
  const server = http.createServer(respond)
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port
  const task = { id: dir, metadata: { fileName: 'track.wav', filePath, url } }
  t.after(async() => {
    await worker.pauseTask(task.id)
    server.closeAllConnections()
    server.close()
  })
  const start = () => new Promise((resolve, reject) => {
    worker.startTask(task, dir, skip, event => {
      if (['complete', 'error'].includes(event.action)) resolve(event)
    }).catch(reject)
  })
  return { filePath, dir, start, cancel: async() => worker.removeTask(task.id, filePath) }
}

for (const resume of [true, false]) {
  test('interrupted transfer recovers with HTTP ' + (resume ? 206 : 200), { timeout: 6500 }, async t => {
    let count = 0
    const job = await transfer(t, (req, res) => {
      if (++count === 1) {
        res.writeHead(200, { 'Content-Length': content.length })
        res.write(content.subarray(0, 20))
        setTimeout(() => res.destroy(), 60)
      } else {
        assert.equal(req.headers.range, 'bytes=10-')
        const data = content.subarray(resume ? 10 : 0)
        res.writeHead(resume ? 206 : 200, { 'Content-Length': data.length })
        res.end(data)
      }
    })
    assert.equal((await job.start()).action, 'complete')
    assert.deepEqual(fs.readFileSync(job.filePath), content)
    assert.deepEqual(fs.readdirSync(job.dir), ['track.wav'])
  })
}

test('another file created mid-transfer is preserved', { timeout: 5000 }, async t => {
  const job = await transfer(t, (req, res) => {
    fs.writeFileSync(job.filePath, 'original')
    res.end(content)
  })
  assert.equal((await job.start()).data.error, 'download_status_error_check_path_exist')
  await job.cancel()
  assert.equal(fs.readFileSync(job.filePath, 'utf8'), 'original')
  assert.deepEqual(fs.readdirSync(job.dir), ['track.wav'])
})

test('disk full during replacement keeps the previous file', { timeout: 5000 }, async t => {
  const job = await transfer(t, (req, res) => res.end(content), false)
  fs.writeFileSync(job.filePath, 'original')
  t.mock.method(fs.promises, 'rename', async() => { throw Object.assign(new Error(), { code: 'ENOSPC' }) })
  assert.equal((await job.start()).data.error, 'download_status_disk_full')
  assert.equal(fs.readFileSync(job.filePath, 'utf8'), 'original')
})

test('cancel stops one transfer and leaves the other download intact', { timeout: 5000 }, async t => {
  const ready = Promise.withResolvers()
  const first = await transfer(t, (req, res) => {
    res.writeHead(200, { 'Content-Length': content.length })
    res.write(content.subarray(0, 20))
    ready.resolve()
  })
  const second = await transfer(t, (req, res) => setTimeout(() => res.end(content), 120))
  void first.start()
  const other = second.start()
  await ready.promise
  await new Promise(resolve => setTimeout(resolve, 40))
  await first.cancel()
  assert.deepEqual(fs.readdirSync(first.dir), [])
  assert.equal((await other).action, 'complete')
  assert.deepEqual(fs.readFileSync(second.filePath), content)
})

test('device removal pauses playback and failed switches do not save an invalid device', async t => {
  let change, select, dispose, pauses = 0
  let devices = ['headset', 'default']
  const messages = []
  const saved = []
  const appSetting = { 'player.mediaDeviceId': 'headset', 'player.isMediaDeviceRemovedStopPlay': true }
  const mediaDevices = {
    async enumerateDevices() { return devices.map(deviceId => ({ deviceId, label: deviceId, kind: 'audiooutput' })) },
    addEventListener(name, cb) { change = cb },
    removeEventListener(name, cb) { assert.equal(cb, change); change = null },
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices } })
  globalThis.window = { i18n: { t: key => key }, app_event: { playerDeviceChanged() {} }, lx: {} }
  t.after(() => {
    delete globalThis.window
    delete globalThis.navigator
    if (previous) Object.defineProperty(globalThis, 'navigator', previous)
  })
  load('renderer/core/useApp/usePlayer/useMediaDevice', {
    '@common/utils/vueTools': { watch(get, cb) { select = cb }, onBeforeUnmount(cb) { dispose = cb } },
    '@renderer/core/player/action': { pause() { pauses++ } },
    '@renderer/plugins/Dialog': { async dialog({ message }) { messages.push(message) } },
    '@renderer/plugins/player': { async setMediaDeviceId(id) { if (id === 'broken') throw new Error() } },
    '@renderer/store/player/state': { isPlay: { value: true } },
    '@renderer/store/setting': { appSetting, saveMediaDeviceId(id) { saved.push(id); appSetting['player.mediaDeviceId'] = id } },
  }).default()
  const tick = () => new Promise(resolve => setImmediate(resolve))
  await tick()
  devices = ['default']
  change()
  await tick()
  assert.equal(pauses, 1)
  devices = ['broken']
  appSetting['player.mediaDeviceId'] = 'broken'
  select('broken')
  await tick()
  assert.equal(appSetting['player.mediaDeviceId'], 'default')
  devices = []
  change()
  await tick()
  assert.deepEqual(saved, ['headset', 'default'])
  assert.deepEqual(messages, ['lx_ui_device_failed', 'media_device__empty_device_tip'])
  dispose()
  assert.equal(change, null)
})
