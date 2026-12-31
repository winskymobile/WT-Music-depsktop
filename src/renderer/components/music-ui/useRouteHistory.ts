import { onBeforeUnmount, ref } from '@common/utils/vueTools'
import type { Router } from 'vue-router'

export const useRouteHistory = (router: Router) => {
  const history = router.options.history
  const canBack = ref(Boolean(history.state.back))
  const canForward = ref(Boolean(history.state.forward))
  const direction = ref(1)
  let position = Number(history.state.position ?? 0)

  const removeHook = router.afterEach((_to, _from, failure) => {
    if (failure) return
    const next = Number(history.state.position ?? 0)
    direction.value = next < position ? -1 : 1
    position = next
    canBack.value = Boolean(history.state.back)
    canForward.value = Boolean(history.state.forward)
  })

  onBeforeUnmount(removeHook)
  return { canBack, canForward, direction }
}
