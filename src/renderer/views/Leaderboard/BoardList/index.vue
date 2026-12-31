<template>
  <ul ref="boardTabs" class="scroll" :class="$style.listsContent" @wheel="scrollTabs">
    <li
      v-for="(item, index) in list"
      :key="item.id" :class="[$style.listsItem, { [$style.active]: item.id == boardId }, { [$style.clicked]: rightClickItemIndex == index }]"
      :aria-current="item.id == boardId ? 'page' : undefined" role="button" tabindex="0" :aria-label="item.name" @keydown.space.prevent="handleToggleList(item.id)"
      @keydown.enter="handleToggleList(item.id)" @click="handleToggleList(item.id)" @contextmenu="handleRigthClick($event, index)"
    >
      <span :class="$style.listsLabel">
        {{ item.name }}
      </span>
    </li>
  </ul>
  <base-menu
    v-model="isShowMenu"
    :menus="menus"
    :xy="menuLocation"
    item-name="name"
    @menu-click="handleMenuClick"
  />
</template>

<script setup>
import { motionAllowed } from '@renderer/components/music-ui/useMotion'
import { watch, shallowReactive, ref, onMounted, onBeforeUnmount } from '@common/utils/vueTools'
import { getBoardsList, setBoard } from '@renderer/store/leaderboard/action'
import { boards } from '@renderer/store/leaderboard/state'
import useMenu from './useMenu'
import { useRouter, useRoute } from '@common/utils/vueRouter'

const props = defineProps({
  source: {
    type: String,
    required: true,
  },
  boardId: {
    type: [String, undefined],
    default: undefined,
  },
})

const emit = defineEmits(['show-menu'])

const router = useRouter()
const route = useRoute()

const list = shallowReactive([])
const rightClickItemIndex = ref(-1)
const boardTabs = ref(null)
function revealCurrent(animate = false) {
  const tabs = boardTabs.value
  const current = tabs?.querySelector('[aria-current]')
  if (!current || !tabs.clientWidth || tabs.scrollWidth <= tabs.clientWidth) return

  // Leave interior selections in place. At either edge, reveal the next group of boards.
  const bounds = tabs.getBoundingClientRect()
  const first = current.previousElementSibling ?? current
  const last = current.nextElementSibling ?? current
  if (first.getBoundingClientRect().left >= bounds.left && last.getBoundingClientRect().right <= bounds.right) return
  const rect = current.getBoundingClientRect()
  tabs.scrollBy({
    left: (rect.left + rect.right - bounds.left - bounds.right) / 2,
    behavior: animate && motionAllowed() ? 'smooth' : 'instant',
  })
}
const observer = new ResizeObserver(() => { revealCurrent() })
onMounted(() => { observer.observe(boardTabs.value) })
onBeforeUnmount(() => { observer.disconnect() })
function scrollTabs(event) {
  if (event.deltaX || event.ctrlKey || event.shiftKey) return
  const tabs = event.currentTarget
  if (tabs.scrollWidth <= tabs.clientWidth) return
  event.preventDefault()
  tabs.scrollLeft += event.deltaY
}
watch([() => props.boardId, () => list.slice()], () => { revealCurrent(true) }, { flush: 'post' })

const handleToggleList = (id) => {
  if (id === props.boardId) {
    revealCurrent(true)
    return
  }
  void router.replace({
    path: route.path,
    query: {
      source: props.source,
      boardId: id,
    },
  })
}

const {
  menus,
  menuLocation,
  isShowMenu,
  showMenu,
  menuClick,
} = useMenu({ emit, list })

const handleRigthClick = (event, index) => {
  rightClickItemIndex.value = index
  showMenu(event, index)
}
const handleMenuClick = (action) => {
  if (rightClickItemIndex.value < 0) return
  let index = rightClickItemIndex.value
  rightClickItemIndex.value = -1
  menuClick(action, index, props.source)
}


watch(() => props.source, async(source) => {
  let boardList = boards[source]
  if (boardList == null) setBoard(boardList = await getBoardsList(source), source)
  if (source !== props.source) return
  list.splice(0, list.length, ...boardList.list)
  if (!props.boardId && boardList.list.length) handleToggleList(boardList.list[0].id)
}, {
  immediate: true,
})

defineExpose({ hideMenu: handleMenuClick })

</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

ul.listsContent:global(.scroll) {
  min-width: 0;
  display: flex;
  gap: 4px;
  padding: 3px;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}
.listsItem {
  flex: none;
  display: flex;
  align-items: center;
  min-height: 29px;
  padding: 0 14px;
  font-size: 13px;
  line-height: 1.4;
  border-radius: 6px;
  cursor: pointer;
  color: var(--lx-muted);
  &:hover, &.clicked { background: var(--lx-hover); }
  &.active { color: var(--lx-text); background: var(--lx-canvas); font-weight: 620; }
}
.listsLabel { white-space: nowrap; }
</style>

