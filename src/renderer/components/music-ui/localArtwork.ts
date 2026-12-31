import { PageCache } from '@renderer/utils/pageCache'

const pictures = new PageCache<string>(36)
const failures = new PageCache<boolean>(36, 15000)
const pending = new Map<string, { promise: Promise<string>, users: Array<() => boolean> }>()
const queue: Array<() => void> = []
let running = 0

function drain() {
  const available = () => running < 4 && queue.length > 0
  while (available()) queue.shift()!()
}

export async function readArtwork(file: string, active = () => true) {
  const existing = pictures.get(file)
  if (existing) return existing
  if (failures.has(file)) return ''
  const job = pending.get(file)
  if (job) {
    job.users.push(active)
    return job.promise
  }
  const users = [active]
  const promise = new Promise<string>(resolve => {
    queue.push(() => {
      if (!users.some(visible => visible())) {
        pending.delete(file)
        resolve('')
        return
      }
      running++
      void window.lx.worker.main.getMusicFilePic(file).catch(() => '').then(url => {
        if (url) pictures.set(file, url)
        else failures.set(file, true)
        resolve(url || '')
      }).finally(() => {
        pending.delete(file)
        running--
        drain()
      })
    })
  })
  pending.set(file, { promise, users })
  drain()
  return promise
}

export function localPath(song: LX.Music.MusicInfo) {
  return song.source === 'local' ? song.meta.filePath : undefined
}
