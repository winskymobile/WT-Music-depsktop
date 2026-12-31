import { nextTick, onBeforeUnmount, onMounted, watch } from '@common/utils/vueTools'
import { isShowAnimation } from '@renderer/store/setting'
import { isShowPlayerDetail, musicInfo } from '@renderer/store/player/state'
import { desktopEase, motionAllowed, useDesktopMotion } from './useMotion'

const getArt = (detail: boolean) => document.getElementById(detail ? 'lx-detail-cover' : 'lx-mini-cover')
const radius = (element: HTMLElement, width: number) =>
  (parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0) * width / element.offsetWidth

export function useCoverFlight() {
  const reduced = useDesktopMotion()
  let version = 0
  let cleanup: (() => void) | undefined

  function cancel() {
    version++
    cleanup?.()
  }

  watch(isShowPlayerDetail, async(show) => {
    const source = document.querySelector<HTMLElement>('.lx-cover-flight') ?? getArt(!show)
    const bounds = source?.getBoundingClientRect()
    const originRadius = source && bounds?.width ? radius(source, bounds.width) : 0
    const copy = source?.cloneNode(true) as HTMLElement | undefined
    cancel()
    const pending = version
    if (!motionAllowed() || !copy || !bounds?.width || !bounds.height) return

    await nextTick()
    if (pending !== version || !motionAllowed()) return
    const target = getArt(show)
    if (!target) return
    const destination = target.getBoundingClientRect()
    if (!destination.width || !destination.height) return
    const targetRadius = radius(target, destination.width)
    const mini = getArt(false)
    const frame = getArt(true)
    copy.removeAttribute('id')
    copy.classList.remove('lx-art-in-flight')
    copy.classList.add('lx-cover-flight')
    copy.setAttribute('aria-hidden', 'true')
    copy.inert = true
    Object.assign(copy.style, {
      top: destination.top + 'px',
      left: destination.left + 'px',
      width: destination.width + 'px',
      height: destination.height + 'px',
    })
    document.getElementById('container')?.append(copy)
    mini?.classList.add('lx-art-in-flight')
    frame?.classList.add('lx-art-in-flight')

    const frames = [0, 0.125, 0.25, 0.5, 0.75, 1].map(offset => {
      const remaining = 1 - offset
      const x = offset + bounds.width / destination.width * remaining
      const y = offset + bounds.height / destination.height * remaining
      const dx = (bounds.left - destination.left) * remaining
      const dy = (bounds.top - destination.top) * remaining
      const corner = originRadius * remaining + targetRadius * offset
      return {
        offset,
        transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + x + ', ' + y + ')',
        borderRadius: (corner / x) + 'px / ' + (corner / y) + 'px',
      }
    })

    const animation = copy.animate(frames, { duration: show ? 350 : 245, easing: desktopEase, fill: 'both' })
    const finish = () => {
      if (cleanup !== finish) return
      cleanup = undefined
      animation.cancel()
      copy.remove()
      mini?.classList.remove('lx-art-in-flight')
      frame?.classList.remove('lx-art-in-flight')
    }
    cleanup = finish
    void animation.finished.then(finish, finish)
  }, { flush: 'sync' })

  watch([isShowAnimation, reduced], () => { if (!motionAllowed()) cancel() })
  watch(() => musicInfo.id, cancel)
  onMounted(() => { window.addEventListener('resize', cancel) })
  onBeforeUnmount(() => {
    window.removeEventListener('resize', cancel)
    cancel()
  })
}
