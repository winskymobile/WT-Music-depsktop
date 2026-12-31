const test = require('node:test')
const assert = require('node:assert/strict')
const load = require('./load-module.cjs')
const { PageCache } = load('renderer/utils/pageCache')
const worker = load('renderer/worker/main/list', {
  '@common/constants': {}, '@common/utils/common': load('common/utils/common'),
  '@common/utils/nodejs': {}, '@renderer/utils/music': {},
})

test('matching keeps song, artist, album and fuzzy priority and returns original positions', () => {
  const data = [['track', 'test', ''], ['test', '', ''], ['song', '', 'test'], ['t-e-s-t', '', ''], ['t-e-s-t', '', '']]
  assert.deepEqual(worker.searchListMusic('one', 'Test', data), [1, 0, 2, 3, 4])
  assert.deepEqual(worker.searchListMusic('one', 'song'), [2])
  assert.deepEqual(worker.searchListMusic('one', '['), [])
})

test('10,000 matches stay ordered and a stale close cannot clear another playlist', () => {
  const fields = Array.from({ length: 10000 }, (_, i) => ['测评曲目 ' + i, '歌手', ''])
  const indices = worker.searchListMusic('two', '测曲', fields)
  assert.equal(indices.length, 10000)
  assert.equal(indices.at(-1), 9999)
  worker.releaseListSearch('one')
  assert.deepEqual(worker.searchListMusic('two', '曲目 9999'), [9999])
  assert.equal(worker.searchListMusic('one', '测曲'), null)
  worker.releaseListSearch('two')
  assert.equal(worker.searchListMusic('two', '测曲'), null)
})

test('page cache evicts the least recently used page and reads do not extend expiry', t => {
  let now = 0
  t.mock.method(Date, 'now', () => now)
  const cache = new PageCache(2, 100)
  cache.set('a', 1)
  cache.set('b', 2)
  now = 90
  assert.equal(cache.get('a'), 1)
  cache.set('c', 3)
  assert.equal(cache.has('b'), false)
  now = 100
  assert.equal(cache.get('a'), undefined)
  assert.equal(cache.get('c'), 3)
})

test('network artwork slots are bounded and cancelled entries never start', () => {
  const { requestImage } = load('renderer/components/music-ui/imageSlots')
  const starts = []
  const jobs = Array.from({ length: 9 }, (_, i) => requestImage(() => starts.push(i)))
  assert.equal(starts.length, 6)
  jobs[6]()
  jobs[0]()
  jobs[0]()
  assert.deepEqual(starts, [0, 1, 2, 3, 4, 5, 7])
  jobs.forEach(stop => stop())
  assert.equal(starts.at(-1), 8)
})

test('embedded artwork deduplicates reads, skips stale rows and retries failed files after expiry', async t => {
  const { readArtwork } = load('renderer/components/music-ui/localArtwork', { '@renderer/utils/pageCache': { PageCache } })
  const reads = []
  let now = 0
  t.mock.method(Date, 'now', () => now)
  globalThis.window = { lx: { worker: { main: { async getMusicFilePic(path) {
    reads.push(path)
    return path === 'bad' && now === 0 ? '' : path
  } } } } }
  t.after(() => { delete globalThis.window })
  const jobs = ['a', 'b', 'c', 'd', 'e', 'a'].map(path => readArtwork(path))
  jobs.push(readArtwork('offscreen', () => false))
  assert.equal(reads.length, 4)
  await Promise.all(jobs)
  assert.deepEqual(reads, ['a', 'b', 'c', 'd', 'e'])
  assert.equal(await readArtwork('bad'), '')
  assert.equal(await readArtwork('bad'), '')
  now = 16000
  assert.equal(await readArtwork('bad'), 'bad')
  assert.equal(reads.filter(file => file === 'bad').length, 2)
})
