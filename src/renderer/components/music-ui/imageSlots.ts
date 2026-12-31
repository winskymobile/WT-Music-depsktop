// A slot belongs to a visible cover until it loads, fails, or leaves the list.
let active = 0
const waiting = new Set<() => void>()

export function requestImage(start: (done: () => void) => void) {
  let started = false
  let finished = false
  const done = () => {
    if (finished) return
    finished = true
    waiting.delete(run)
    if (!started) return
    active--
    waiting.values().next().value?.()
  }
  const run = () => {
    waiting.delete(run)
    started = true
    active++
    start(done)
  }
  if (active < 6) run()
  else waiting.add(run)
  return done
}
