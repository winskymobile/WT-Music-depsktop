import { app, net } from 'electron'
import { autoUpdater } from 'electron-updater'
import { compareVer, log } from '@common/utils'
import { latestReleaseApi, manualUpdates, readRelease, releasesUrl } from '@common/release'
import repo from '@common/releaseRepo.json'
import { mainOn } from '@common/mainIpc'
import { isExistWindow, sendEvent } from './index'
import { WIN_MAIN_RENDERER_EVENT_NAME as events } from '@common/ipcNames'

const notify = (type: string, info: unknown) => {
  if (isExistWindow()) sendEvent(type, info)
}

// GitHub's web endpoint is independent of the anonymous REST rate limit.
// Never follow a redirect to a different repository or download its contents.
const latestTag = async() => new Promise<string | null>((resolve, reject) => {
  const request = net.request({ url: `${releasesUrl}/latest`, method: 'HEAD', redirect: 'manual' })
  const timer = setTimeout(() => {
    reject(new Error('GitHub release redirect timed out'))
    request.abort()
  }, 10000)
  request.on('redirect', (_status, _method, url) => {
    clearTimeout(timer)
    const prefix = `${releasesUrl}/tag/`
    if (url === releasesUrl) resolve(null)
    else if (url.startsWith(prefix)) resolve(url.slice(prefix.length))
    else reject(new Error('Unexpected release redirect'))
    request.abort()
  })
  request.on('error', error => {
    clearTimeout(timer)
    reject(error)
  })
  request.on('response', response => {
    clearTimeout(timer)
    reject(new Error(`Unexpected release response: ${response.statusCode}`))
    request.abort()
  })
  request.end()
})

const getRelease = async() => {
  try {
    const response = await net.fetch(latestReleaseApi, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'WT-Music-Desktop' },
      signal: AbortSignal.timeout(15000),
      cache: 'no-store',
    })
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`GitHub Releases HTTP ${response.status}`)
    return readRelease(await response.json())
  } catch {
    const tag = await latestTag()
    return tag == null ? null : readRelease({ tag_name: tag })
  }
}

// Ad-hoc macOS builds check versions without invoking Squirrel installation.
const checkRelease = async() => {
  try {
    const info = await getRelease()
    if (!info) {
      notify(events.update_error, 'no-release')
      return
    }
    notify(compareVer(app.getVersion(), info.version) < 0 ? events.update_available : events.update_not_available, info)
  } catch (error) {
    log.warn('WT Music release check failed', error)
    notify(events.update_error, 'unavailable')
  }
}

export default () => {
  if (manualUpdates) {
    mainOn(events.update_check, () => { void checkRelease() })
    return
  }

  autoUpdater.logger = log
  autoUpdater.setFeedURL({ provider: 'github', ...repo })
  autoUpdater.on('update-available', info => { notify(events.update_available, info) })
  autoUpdater.on('update-not-available', info => { notify(events.update_not_available, info) })
  autoUpdater.on('download-progress', progress => { notify(events.update_progress, progress) })
  autoUpdater.on('update-downloaded', info => { notify(events.update_downloaded, info) })
  autoUpdater.on('error', error => {
    log.warn('Native update failed', error)
    void checkRelease()
  })

  mainOn(events.update_check, () => {
    if (!autoUpdater.isUpdaterActive()) {
      void checkRelease()
      return
    }
    autoUpdater.autoDownload = global.lx.appSetting['common.tryAutoUpdate']
    // electron-updater also emits the error event for rejected checks.
    void autoUpdater.checkForUpdates().catch(error => { log.warn(error) })
  })
  mainOn(events.update_download_update, () => {
    void autoUpdater.downloadUpdate().catch(error => { log.warn(error) })
  })
  mainOn(events.quit_update, () => {
    global.lx.isSkipTrayQuit = true
    setTimeout(() => { autoUpdater.quitAndInstall(true, true) }, 1000)
  })
}
