import { computed } from '@common/utils/vueTools'
import { themeShouldUseDarkColors } from '@renderer/store'
import { appSetting, updateSetting } from '@renderer/store/setting'

export const useDesktopTheme = () => {
  const effectiveTheme = computed(() => {
    const id = appSetting['theme.id']
    if (id != 'auto') return id
    return themeShouldUseDarkColors.value ? appSetting['theme.darkId'] : appSetting['theme.lightId']
  })
  const dark = computed(() => effectiveTheme.value == appSetting['theme.darkId'] || effectiveTheme.value == 'black')
  const isCustom = computed(() => !['green', 'black'].includes(effectiveTheme.value))

  const toggle = () => {
    updateSetting({
      'theme.id': dark.value ? appSetting['theme.lightId'] : appSetting['theme.darkId'],
    })
  }

  return { dark, isCustom, toggle }
}
