import { ref } from '@common/utils/vueTools'

export const queueOpen = ref(false)

export const closeQueue = () => {
  document.querySelector<HTMLElement>('#lx-queue-toggle')?.focus({ preventScroll: true })
  queueOpen.value = false
}
