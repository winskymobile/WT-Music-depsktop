import { dialog } from '@renderer/plugins/Dialog'
import { addListMusics, setFetchingListStatus } from '@renderer/store/list/action'
import { showSelectDialog } from '@renderer/utils/ipc'


export const addLocalFile = async(listInfo: LX.List.MyListInfo) => {
  const { canceled, filePaths } = await showSelectDialog({
    title: window.i18n.t('lists__add_local_file_desc'),
    properties: ['openFile', 'multiSelections'],
    filters: [
      // https://support.google.com/chromebook/answer/183093
      // 3gp, .avi, .mov, .m4v, .m4a, .mp3, .mkv, .ogm, .ogg, .oga, .webm, .wav
      { name: 'Media File', extensions: ['mp3', 'flac', 'ogg', 'oga', 'wav', 'm4a'] },
      // { name: 'All Files', extensions: ['*'] },
    ],
  })
  if (canceled || !filePaths.length) return

  let skipped = 0
  setFetchingListStatus(listInfo.id, true)
  try {
    for (let offset = 0; offset < filePaths.length; offset += 200) {
      const paths = filePaths.slice(offset, offset + 200)
      const tracks = await window.lx.worker.main.createLocalMusicInfos(paths)
      skipped += paths.length - tracks.length
      if (tracks.length) await addListMusics(listInfo.id, tracks)
    }
  } catch {
    void dialog(window.i18n.t('lx_ui_import_interrupted'))
    return
  } finally {
    setFetchingListStatus(listInfo.id, false)
  }
  if (skipped) void dialog(window.i18n.t('lx_ui_import_skipped', { count: skipped }))
}
