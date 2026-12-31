import {
  onBeforeUnmount,
  watch,
} from '@common/utils/vueTools'
import { pause } from '@renderer/core/player/action'
import { dialog } from '@renderer/plugins/Dialog'
import { setMediaDeviceId } from '@renderer/plugins/player'
import { isPlay } from '@renderer/store/player/state'
import { appSetting, saveMediaDeviceId } from '@renderer/store/setting'

const getDevices = async() => {
  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices.filter(({ kind }) => kind == 'audiooutput')
}

let isShowingTipAlert = false

export default () => {
  let prevDeviceLabel: string | null = null
  let prevDeviceId = ''

  const remember = (device: MediaDeviceInfo) => {
    prevDeviceLabel = device.label
    prevDeviceId = device.deviceId
  }
  let revision = 0
  let pending = Promise.resolve()

  const report = (key: 'media_device__empty_device_tip' | 'lx_ui_device_failed') => {
    if (isShowingTipAlert) return
    isShowingTipAlert = true
    void dialog({ message: window.i18n.t(key), confirmButtonText: window.i18n.t('ok') })
      .finally(() => { isShowingTipAlert = false })
  }

  const refresh = (deviceChanged: boolean) => {
    const current = ++revision
    const requested = appSetting['player.mediaDeviceId']
    pending = pending.then(async() => {
      if (current !== revision) return
      const devices = await getDevices()
      if (current !== revision) return
      const device = devices.find(item => item.deviceId === requested) ??
        devices.find(item => item.deviceId === 'default') ?? devices[0]
      if (deviceChanged && prevDeviceLabel != null && (prevDeviceId !== device?.deviceId || prevDeviceLabel !== device.label)) {
        window.app_event.playerDeviceChanged()
        if (appSetting['player.isMediaDeviceRemovedStopPlay'] && isPlay.value) {
          window.lx.isPlayedStop = true
          pause()
        }
      }
      if (!device) {
        prevDeviceLabel = null
        prevDeviceId = ''
        report('media_device__empty_device_tip')
        return
      }
      let target = device
      if (prevDeviceId !== target.deviceId || !deviceChanged) {
        try {
          await setMediaDeviceId(target.deviceId)
        } catch (err) {
          const fallback = devices.find(item => item.deviceId === 'default')
          if (current !== revision) return
          if (!fallback || target === fallback) throw err
          await setMediaDeviceId(fallback.deviceId)
          target = fallback
        }
      }
      if (current !== revision) return
      remember(target)
      if (!deviceChanged || requested !== target.deviceId) saveMediaDeviceId(target.deviceId)
    }).catch(() => {
      if (current !== revision) return
      if (prevDeviceId) appSetting['player.mediaDeviceId'] = prevDeviceId
      report('lx_ui_device_failed')
    })
  }
  const handleMediaListChange = () => { refresh(true) }
  watch(() => appSetting['player.mediaDeviceId'], id => {
    if (prevDeviceId !== id) refresh(false)
  })
  refresh(false)
  navigator.mediaDevices.addEventListener('devicechange', handleMediaListChange)
  onBeforeUnmount(() => {
    revision++
    navigator.mediaDevices.removeEventListener('devicechange', handleMediaListChange)
  })
}
