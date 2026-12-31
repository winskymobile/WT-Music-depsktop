import { ref, watch, computed, onBeforeUnmount } from '@common/utils/vueTools'
import { playMusicInfo, playInfo } from '@renderer/store/player/state'
import { getListMusics } from '@renderer/store/list/action'
import { appSetting } from '@renderer/store/setting'


export default ({ props, onLoadedList }) => {
  const rightClickSelectedIndex = ref(-1)
  const selectedIndex = ref(-1)
  const dom_listContent = ref(null)
  const listRef = ref(null)

  const excludeListIds = computed(() => ([props.listId]))


  const list = ref([])
  const loading = ref(false)
  const failed = ref(false)
  let revision = 0
  const loadList = async(reset = false) => {
    const current = ++revision
    const id = props.listId
    const initial = reset || loading.value || failed.value
    failed.value = false
    if (reset) {
      loading.value = true
      list.value = []
      selectedIndex.value = rightClickSelectedIndex.value = -1
    }
    try {
      const songs = await getListMusics(id)
      if (current !== revision || id !== props.listId) return
      list.value = [...songs]
      if (initial) onLoadedList()
    } catch (err) {
      if (current === revision) failed.value = true
      console.error(err)
    } finally {
      if (current === revision) loading.value = false
    }
  }
  watch(() => props.listId, () => { loadList(true) }, { immediate: true })

  const playerInfo = computed(() => ({
    isPlayList: playMusicInfo.listId == props.listId,
    playIndex: playInfo.playIndex,
  }))

  const setSelectedIndex = index => {
    selectedIndex.value = index
  }

  const isShowSource = computed(() => appSetting['list.isShowSource'])

  const handleMyListUpdate = (ids) => {
    if (ids.includes(props.listId)) loadList()
  }

  window.app_event.on('myListUpdate', handleMyListUpdate)

  onBeforeUnmount(() => {
    revision++
    window.app_event.off('myListUpdate', handleMyListUpdate)
  })

  return {
    loading,
    failed,
    loadList,
    rightClickSelectedIndex,
    selectedIndex,
    dom_listContent,
    listRef,
    list,
    playerInfo,
    setSelectedIndex,
    isShowSource,
    excludeListIds,
  }
}
