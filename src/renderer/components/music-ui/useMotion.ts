import { onBeforeUnmount, onMounted, ref } from '@common/utils/vueTools'
import { isShowAnimation } from '@renderer/store/setting'

export const desktopEase = 'cubic-bezier(.16, 1, .3, 1)'

export const motionAllowed = () => isShowAnimation.value &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const useDesktopMotion = () => {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduce = ref(media.matches)
  const update = () => { reduce.value = media.matches }
  onMounted(() => { media.addEventListener('change', update) })
  onBeforeUnmount(() => { media.removeEventListener('change', update) })
  return reduce
}
