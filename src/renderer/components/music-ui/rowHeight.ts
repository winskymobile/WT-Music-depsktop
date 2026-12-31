import { computed } from '@common/utils/vueTools'
import { isFullscreen } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import { getFontSizeWithScreen } from '@renderer/utils'

const heights = { compact: 40, standard: 49, comfortable: 60 }
export const listItemHeight = computed(() => {
  const font = isFullscreen.value ? getFontSizeWithScreen() : appSetting['common.fontSize']
  return Math.max(heights[appSetting['list.density']] ?? 49, Math.ceil(font * 2.45))
})
