import { ref, onBeforeUnmount } from '@common/utils/vueTools'

export default ({ setSelectedIndex, handlePlayMusic, listRef }) => {
  const isShowSearchBar = ref(false)
  const searchList = ref([])
  let highlightTimer

  const handleShowSearchBar = () => {
    isShowSearchBar.value = true
  }

  const handleMusicSearchAction = ({ action, data: { index, isPlay } = {} }) => {
    isShowSearchBar.value = false
    switch (action) {
      case 'listClick':
        if (index < 0) return
        listRef.value.scrollToIndex(index, -150, true, completed => {
          if (completed !== true) return
          clearTimeout(highlightTimer)
          setSelectedIndex(index)
          if (isPlay) handlePlayMusic(index)
          highlightTimer = setTimeout(() => {
            setSelectedIndex(-1)
          }, 600)
        })
        break
    }
  }

  window.key_event.on('key_mod+f_down', handleShowSearchBar)

  onBeforeUnmount(() => {
    clearTimeout(highlightTimer)
    window.key_event.off('key_mod+f_down', handleShowSearchBar)
  })

  return {
    isShowSearchBar,
    searchList,
    handleMusicSearchAction,
  }
}
