import { nextTick, onBeforeUnmount, watch } from '@common/utils/vueTools'
import {
  onUpdateAvailable,
  onUpdateDownloaded,
  onUpdateError,
  onUpdateNotAvailable,
  onUpdateProgress,
  getIgnoreVersion,
  getLastStartInfo,
  saveLastStartInfo,
} from '@renderer/utils/ipc'
import { compareVer, isWin } from '@common/utils'
import { isShowChangeLog, versionInfo } from '@renderer/store'
import { dialog } from '@renderer/plugins/Dialog'
import { appSetting } from '@renderer/store/setting'

export default () => {
  let isShowedChangeLog = false

  // 更新超时定时器
  let updateTimeout: number | null = null
  const startUpdateTimeout = () => {
    if (window.lx.isProd && !(isWin && process.arch.includes('arm'))) {
      updateTimeout = window.setTimeout(() => {
        updateTimeout = null
        void nextTick(() => {
          versionInfo.showModal = true
          setTimeout(() => {
            void dialog({
              message: window.i18n.t('update__timeout_top'),
              confirmButtonText: window.i18n.t('alert_button_text'),
            })
          }, 500)
        })
      }, 60 * 60 * 1000)
    }
  }

  const clearUpdateTimeout = () => {
    if (!updateTimeout) return
    clearTimeout(updateTimeout)
    updateTimeout = null
  }

  const handleShowChangeLog = () => {
    isShowedChangeLog = true
    void getLastStartInfo().then((version) => {
      if (!versionInfo.newVersion || version == process.versions.app) return
      saveLastStartInfo(process.versions.app)
      if (!appSetting['common.showChangeLog']) return
      if (version) {
        if (compareVer(process.versions.app, version) < 0) {
          void dialog({
            message: window.i18n.t('update__downgrade_tip', { ver: `${version} → ${process.versions.app}` }),
            confirmButtonText: window.i18n.t('update__ignore_confirm_tip_confirm'),
          })
          return
        }

        if (compareVer(version, versionInfo.newVersion.version) >= 0) return
      } else if (
        // 如果当前版本不在已发布的版本中，则不需要显示更新日志
        ![{ version: versionInfo.newVersion.version, desc: '' }, ...(versionInfo.newVersion.history ?? [])]
          .some(i => i.version == process.versions.app)
      ) return
      isShowChangeLog.value = true
    })
  }

  const setRelease = (info: { version: string, releaseNotes?: unknown, manual?: boolean }) => {
    clearUpdateTimeout()
    versionInfo.isUnknown = false
    versionInfo.noRelease = false
    versionInfo.manual = !!info.manual
    versionInfo.status = 'idle'
    versionInfo.downloadProgress = null
    versionInfo.newVersion = {
      version: info.version,
      desc: typeof info.releaseNotes === 'string' ? info.releaseNotes : '',
      history: [],
    }
  }

  const showUnlessIgnored = () => {
    void getIgnoreVersion().then(ignored => {
      if (versionInfo.newVersion && versionInfo.newVersion.version !== ignored) versionInfo.showModal = true
    })
  }

  const rUpdateAvailable = onUpdateAvailable(({ params: info }) => {
    setRelease(info)
    versionInfo.isLatest = false
    if (!info.manual && appSetting['common.tryAutoUpdate']) {
      versionInfo.status = 'downloading'
      startUpdateTimeout()
    }
    showUnlessIgnored()
  })
  const rUpdateNotAvailable = onUpdateNotAvailable(({ params: info }) => {
    setRelease(info)
    versionInfo.isLatest = true
    handleShowChangeLog()
  })
  const rUpdateError = onUpdateError(({ params }) => {
    clearUpdateTimeout()
    versionInfo.newVersion = null
    versionInfo.isLatest = false
    versionInfo.noRelease = params === 'no-release'
    versionInfo.isUnknown = true
    versionInfo.status = 'error'
  })
  const rUpdateProgress = onUpdateProgress(({ params: progress }) => {
    versionInfo.downloadProgress = progress
  })
  const rUpdateDownloaded = onUpdateDownloaded(({ params: info }) => {
    setRelease(info)
    versionInfo.status = 'downloaded'
    showUnlessIgnored()
  })

  watch(() => versionInfo.showModal, (visible) => {
    if (!versionInfo.newVersion || visible || isShowedChangeLog || versionInfo.status == 'downloaded') return
    setTimeout(() => {
      handleShowChangeLog()
    }, 1000)
  })

  onBeforeUnmount(() => {
    clearUpdateTimeout()
    rUpdateAvailable()
    rUpdateNotAvailable()
    rUpdateError()
    rUpdateProgress()
    rUpdateDownloaded()
  })
}
