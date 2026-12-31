import { ref, watch, nextTick, onMounted, onBeforeUnmount } from '@common/utils/vueTools'
import { useRoute, useRouter } from '@common/utils/vueRouter'
import { setListPosition, getListPosition } from '@renderer/utils/data'
import { appSetting } from '@renderer/store/setting'

export default ({ props, listRef, list, listItemHeight, handleRestoreScroll }) => {
  const showTop = ref(false)
  watch(() => props.listId, () => { showTop.value = false })
  const route = useRoute()
  const router = useRouter()

  // Preserve the top song when editing a playlist or changing row density.
  watch([list, listItemHeight], ([rows, height], [previous, oldHeight]) => {
    if (!previous.length || !rows.length || !listRef.value) return
    const top = listRef.value.getScrollTop()
    const anchor = previous[Math.floor(top / oldHeight)]
    if (!anchor || !top) return
    const position = rows.findIndex(row => row.id === anchor.id)
    if (position < 0) return
    nextTick(() => {
      if (rows === list.value) listRef.value?.scrollTo(position * height + top % oldHeight)
    })
  })
  const saveListPosition = () => {
    if (!list.value.length) return
    const position = listRef.value?.getScrollTop() || 0
    showTop.value = position > listItemHeight.value * 4
    setListPosition(props.listId, position)
  }

  const handleScrollList = (index, isAnimation, callback = () => {}) => {
    listRef.value.scrollToIndex(index, -150, isAnimation, callback)
  }

  const restoreScroll = async(index, isAnimation) => {
    // console.log(index, isAnimation)
    if (!list.value.length) return
    if (index == null) {
      const id = props.listId
      const location = await getListPosition(id) || 0
      if (id !== props.listId) return
      if (appSetting['list.isSaveScrollLocation'] && location != null) {
        listRef.value?.scrollTo(location)
      }
      return
    }

    handleScrollList(index, isAnimation)
  }

  onMounted(() => {
    handleRestoreScroll(route.query.scrollIndex, false)
    if (route.query.scrollIndex != null) {
      router.replace({
        path: '/list',
        query: {
          id: props.listId,
          updated: true,
        },
      })
    }
  })
  onBeforeUnmount(() => {
    saveListPosition()
  })

  return {
    showTop,
    saveListPosition,
    restoreScroll,
  }
}
