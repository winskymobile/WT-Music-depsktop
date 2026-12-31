import { constants, promises as fs } from 'node:fs'
import path from 'node:path'
import { createDownload, type DownloaderType, type Options as DownloadOptions } from '@common/utils/download'
// import music from '@renderer/utils/musicSdk'
import { createDownloadInfo } from './utils'
// import {
//   filterFileName,
// } from '@common/utils/common'
// import {
//   assertApiSupport,
//   getExt,
// } from '..'
import { checkAndCreateDir, checkPath, toMD5 } from '@common/utils/nodejs'
import { DOWNLOAD_STATUS } from '@common/constants'
// import { download as eventDownloadNames } from '@renderer/event/names'

// window.downloadList = []
// window.downloadListFull = []
// window.downloadListFullMap = new Map()

const dls = new Map<string, DownloaderType>()
const tryNum = new Map<string, number>()
const taskActions = new Map<string, (action: LX.Download.DownloadTaskActions) => void>()
const tasks = new Map<string, LX.Download.ListItem>()

export const checkList = (list: LX.Download.ListItem[], musicInfo: LX.Music.MusicInfo, quality: LX.Quality, ext: string): boolean => {
  return list.some(s => s.id === musicInfo.id && (s.metadata.quality === quality || s.metadata.ext === ext))
}

// const removeTask = (id: string) => {
//   dls.delete(id)
//   tryNum.delete(id)
//   taskActions.delete(id)
//   tasks.delete(id)
// }
const sendAction = (id: string, action: LX.Download.DownloadTaskActions) => {
  const callback = taskActions.get(id)
  if (!callback) return
  callback(action)
}

export const createDownloadTasks = (
  list: LX.Music.MusicInfoOnline[],
  quality: LX.Quality,
  fileNameFormat: string,
  qualityList: LX.QualityList,
  listId?: string,
): LX.Download.ListItem[] => {
  return list.map(musicInfo => {
    return createDownloadInfo(musicInfo, quality, fileNameFormat, qualityList, listId)
  }).filter(task => task)
  // commit('addTasks', { list: taskList, addMusicLocationType: rootState.setting.list.addMusicLocationType })
  // let result = getStartTask(downloadList, DOWNLOAD_STATUS, rootState.setting.download.maxDownloadNum)
  // while (result) {
  //   dispatch('startTask', result)
  //   result = getStartTask(downloadList, DOWNLOAD_STATUS, rootState.setting.download.maxDownloadNum)
  // }
}

// Only the task's partial file may be truncated or deleted during a retry.
const partialName = (id: string) => `.wt-${toMD5(id)}.part`

const publish = async(task: LX.Download.ListItem, savePath: string, skipExisting: boolean) => {
  const partial = path.join(savePath, partialName(task.id))
  const destination = path.join(savePath, task.metadata.fileName)
  if (skipExisting) {
    // Exclusive creation protects files created by another task during the transfer.
    try {
      await fs.link(partial, destination)
    } catch (err: any) {
      if (!['ENOTSUP', 'EPERM', 'ENOSYS', 'EOPNOTSUPP'].includes(err.code)) throw err
      await fs.copyFile(partial, destination, constants.COPYFILE_EXCL)
    }
    await fs.unlink(partial).catch(() => {})
  } else {
    await fs.rename(partial, destination)
  }
}

const createTask = async(downloadInfo: LX.Download.ListItem, savePath: string, skipExistFile: boolean, proxy?: { host: string, port: number }) => {
  // console.log('createTask', downloadInfo, savePath)
  // 开始任务
  /* commit('onStart', downloadInfo)
  commit('setStatusText', { downloadInfo, text: '任务初始化中' }) */
  if (!await checkAndCreateDir(savePath)) {
    if (tasks.get(downloadInfo.id) !== downloadInfo) return
    sendAction(downloadInfo.id, {
      action: 'error',
      data: {
        error: 'download_status_error_check_path',
      },
    })
    return
  }
  const current = () => tasks.get(downloadInfo.id) === downloadInfo
  if (skipExistFile && await checkPath(downloadInfo.metadata.filePath)) {
    if (current()) sendAction(downloadInfo.id, { action: 'error', data: { error: 'download_status_error_check_path_exist' } })
    return
  }
  if (!current()) return
  const retry = () => {
    if (current()) void dls.get(downloadInfo.id)?.start().catch(onWriteError)
  }
  const onWriteError = (err: NodeJS.ErrnoException) => {
    if (!current()) return
    if (err.code === 'ENOSPC' || err.code === 'EDQUOT') {
      sendAction(downloadInfo.id, { action: 'error', data: { error: 'download_status_disk_full' } })
    } else if (err.code === 'EEXIST') {
      sendAction(downloadInfo.id, { action: 'error', data: { error: 'download_status_error_check_path_exist' } })
    } else {
      sendAction(downloadInfo.id, { action: 'error', data: { error: 'download_status_error_write', message: err.message } })
    }
  }

  const downloadOptions: DownloadOptions = {
    url: downloadInfo.metadata.url ?? '',
    path: savePath,
    fileName: partialName(downloadInfo.id),
    method: 'get',
    proxy,
    onCompleted() {
      if (!current()) return
      void publish(downloadInfo, savePath, skipExistFile).then(() => {
        if (!current()) return
        downloadInfo.isComplate = true
        downloadInfo.status = DOWNLOAD_STATUS.COMPLETED
        sendAction(downloadInfo.id, { action: 'complete' })
      }).catch(onWriteError)
    },
    onError(err: any) {
      if (!current()) return
      if (['EPERM', 'EACCES', 'ENOSPC', 'EDQUOT', 'EROFS'].includes(err.code)) {
        onWriteError(err)
        return
      }
      let retryNum = tryNum.get(downloadInfo.id) ?? 0
      tryNum.set(downloadInfo.id, ++retryNum)
      if (retryNum > 2) {
        sendAction(downloadInfo.id, {
          action: 'error',
          data: {
            message: err.message,
          },
        })
        // dispatch('startTask')
        return
      }
      if (err.code == 'ENOTFOUND') {
        sendAction(downloadInfo.id, { action: 'refreshUrl' })
      } else {
        console.log('Download failed, Attempting Retry')
        setTimeout(retry, 1000)
      }
    },
    onFail(response) {
      if (!current()) return
      let retryNum = tryNum.get(downloadInfo.id) ?? 0
      tryNum.set(downloadInfo.id, ++retryNum)
      if (retryNum > 2) {
        if (response.statusCode) {
          sendAction(downloadInfo.id, {
            action: 'error',
            data: {
              error: 'download_status_error_response',
              message: String(response.statusCode),
            },
          })
        } else {
          sendAction(downloadInfo.id, {
            action: 'error',
            data: {},
          })
        }
        return
      }
      switch (response.statusCode) {
        case 401:
        case 403:
        case 410:
          sendAction(downloadInfo.id, { action: 'refreshUrl' })
          // commit('onError', { downloadInfo, errorMsg: '链接失效' })
          // refreshUrl.call(_this, commit, downloadInfo, rootState.setting.download.isUseOtherSource)
          break
        default:
          setTimeout(retry, 1000)
          console.log('正在重试')
          // commit('setStatusText', { downloadInfo, text: '正在重试' })
          break
      }
    },
    onStart() {
      if (!current()) return
      sendAction(downloadInfo.id, { action: 'start' })
      console.log('on start')
    },
    onProgress(status) {
      if (!current()) return
      downloadInfo.total = status.total
      downloadInfo.downloaded = status.downloaded
      downloadInfo.progress = status.progress
      downloadInfo.speed = status.speed
      downloadInfo.writeQueue = status.writeQueue
      sendAction(downloadInfo.id, { action: 'progress', data: status })
      // console.log(status)
    },
    onStop() {
      console.log('on stop')
      // sendAction(downloadInfo.id, { action: 'pause' })
      // commit('pauseTask', downloadInfo)
      // dispatch('startTask')
    },
  }
  // commit('setStatusText', { downloadInfo, text: '获取URL中...' })

  tryNum.set(downloadInfo.id, 0)
  dls.set(downloadInfo.id, createDownload(downloadOptions))
}

export const updateUrl = (id: string, url: string) => {
  const task = tasks.get(id)
  if (!task) return
  task.metadata.url = url
  // commit('setStatusText', { downloadInfo, text: '链接刷新成功' })
  const dl = dls.get(id)
  if (!dl) return
  dl.refreshUrl(url)
  dl.start().catch(err => {
    sendAction(id, {
      action: 'error',
      data: {
        message: err.message,
      },
    })
  })
}

export const startTask = async(downloadInfo: LX.Download.ListItem, savePath: string, skipExistFile: boolean, callback: (action: LX.Download.DownloadTaskActions) => void, proxy?: { host: string, port: number }) => {
  await pauseTask(downloadInfo.id)

  tasks.set(downloadInfo.id, downloadInfo)
  taskActions.set(downloadInfo.id, callback)
  await createTask(downloadInfo, savePath, skipExistFile, proxy)
}

export const pauseTask = async(id: string) => {
  const dl = dls.get(id)
  dls.delete(id)
  tasks.delete(id)
  taskActions.delete(id)
  tryNum.delete(id)
  if (dl) await dl.stop()
}

export const removeTask = async(id: string, filePath?: string) => {
  const destination = tasks.get(id)?.metadata.filePath ?? filePath
  await pauseTask(id)
  if (destination && !tasks.has(id)) {
    await fs.rm(path.join(path.dirname(destination), partialName(id)), { force: true })
  }
}
