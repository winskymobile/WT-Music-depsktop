<template>
  <div v-if="queueOpen" class="lx-queue-mask" @click="closeQueue" />
  <aside
    id="lx-play-queue"
    class="lx-queue lx-glass"
    role="dialog" :aria-modal="queueOpen"
    :class="{ 'lx-queue-open': queueOpen }"
    :inert="!queueOpen"
    :aria-hidden="!queueOpen"
    :aria-label="$t('lx_ui_queue')"
    @keydown.tab="cycleFocus" @keydown.esc.stop.prevent="closeQueue"
  >
    <header class="lx-queue-head">
      <h2>{{ $t('lx_ui_queue') }}</h2>
      <button ref="closeButton" type="button" class="lx-icon-button" :title="$t('close')" :aria-label="$t('close')" @click="closeQueue">
        <Icon name="close" />
      </button>
    </header>
    <template v-if="queueOpen && musicInfo.id">
      <p class="lx-queue-label">{{ $t('lx_ui_now_playing') }}</p>
      <button class="lx-queue-track lx-current" type="button" :title="$t(isPlay ? 'player__pause' : 'player__play')" @click="togglePlay">
        <Artwork :src="musicInfo.pic" />
        <span><strong>{{ musicInfo.name }}</strong><small>{{ musicInfo.singer }}</small></span>
        <Icon :name="isPlay ? 'wave' : 'play'" />
      </button>
    </template>
    <div v-if="queueOpen && (total || query)" class="lx-queue-tools">
      <label>
        <Icon name="search" />
        <input v-model="query" type="search" :placeholder="$t('lx_ui_queue_search')" :aria-label="$t('lx_ui_queue_search')" @keydown.esc="clearSearch">
        <small aria-live="polite">{{ total }}</small>
      </label>
      <button v-if="offset > 200" type="button" class="lx-icon-button" :title="$t('lx_ui_top')" :aria-label="$t('lx_ui_top')" @click="backToTop">
        <Icon name="up" />
      </button>
    </div>
    <div v-if="queueOpen" ref="body" class="lx-queue-body scroll" @scroll.passive="readPosition">
      <div v-if="total" class="lx-queue-space" :style="{ height: height + 'px' }">
        <h3 v-if="laterCount" class="lx-queue-label">{{ $t('list__play_later') }} <span>{{ laterCount }}</span></h3>
        <h3 v-if="nextCount" class="lx-queue-label" :style="{ top: nextStart + 'px' }">{{ $t('lx_ui_queue_next') }} <span>{{ nextCount }}</span></h3>
        <div
          v-for="row in rows" :key="row.key" class="lx-queue-row" :data-position="row.position"
          :class="{ 'lx-queue-drop': dropIndex === row.position }" :style="{ top: row.top + 'px' }"
          :draggable="row.later && !filter" @dragstart="startDrag($event, row.position)" @dragend="endDrag"
          @dragover="dragOver($event, row.position)" @drop.prevent="move(dragIndex, row.position)"
          @keydown.up.prevent="step($event, row.position, -1)" @keydown.down.prevent="step($event, row.position, 1)"
        >
          <button
            class="lx-queue-track" type="button" :title="trackTitle(row.song)" :aria-label="trackTitle(row.song)"
            :aria-description="row.later && !filter ? $t('lx_ui_reorder') : undefined"
            @click="row.later ? playLater(row.index) : playFromList(row.track)"
          >
            <span v-if="row.later && !filter" class="lx-queue-grip" :title="$t('lx_ui_reorder')" aria-hidden="true">⠿</span>
            <Artwork :src="row.song.meta.picUrl" :file="localPath(row.song)" />
            <span><strong>{{ row.song.name }}</strong><small>{{ row.song.singer }}</small></span>
          </button>
          <button
            v-if="row.later" class="lx-icon-button lx-queue-remove" type="button" :title="$t('lx_ui_queue_remove')"
            :aria-label="$t('lx_ui_queue_remove') + ' ' + row.song.name" @click="removeLater(row.index, row.position)"
          >
            <Icon name="minus" />
          </button>
        </div>
      </div>
      <p v-if="filter && !total" class="lx-queue-empty" role="status">{{ $t('lx_ui_search_empty') }}</p>
      <p v-else-if="random" class="lx-queue-empty">{{ $t('lx_ui_queue_random') }}</p>
      <p v-else-if="!total && musicInfo.id" class="lx-queue-empty">{{ $t('lx_ui_queue_empty') }}</p>
      <div v-else-if="!total" class="lx-queue-start">
        <Icon name="queue" />
        <strong>{{ $t('lx_ui_queue_empty') }}</strong>
        <p>{{ $t('lx_ui_queue_hint') }}</p>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from '@common/utils/vueTools'
import { playListById, playNext, togglePlay } from '@renderer/core/player'
import { addTempPlayList, getList, removeTempPlayList } from '@renderer/store/player/action'
import { isPlay, musicInfo, playInfo, playMusicInfo, tempPlayList } from '@renderer/store/player/state'
import { appSetting } from '@renderer/store/setting'
import { assertApiSupport } from '@renderer/store/utils'
import Icon from './Icon.vue'
import Artwork from './Artwork.vue'
import { localPath } from './localArtwork'
import { closeQueue, queueOpen } from './queue'

type QueueTrack = LX.Music.MusicInfo | LX.Download.ListItem
const asSong = (item: QueueTrack) => 'metadata' in item ? item.metadata.musicInfo : item
const closeButton = ref<HTMLButtonElement | null>(null)
const body = ref<HTMLElement | null>(null)
const query = ref('')
const filter = computed(() => query.value.trim().toLowerCase())
const offset = ref(0)
const viewport = ref(500)
const rowHeight = 56
const labelHeight = 32
const dropIndex = ref(-1)
let dragIndex = -1
const trackTitle = (song: LX.Music.MusicInfo) => [song.name, song.singer].filter(Boolean).join(' — ')

watch(queueOpen, visible => {
  query.value = ''
  offset.value = 0
  endDrag()
  if (!visible) return
  void nextTick(() => closeButton.value?.focus({ preventScroll: true }))
})

function cycleFocus(event: KeyboardEvent) {
  const buttons = (event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button:not(:disabled),input')
  const first = buttons[0]
  const last = buttons[buttons.length - 1]
  if (event.target !== (event.shiftKey ? first : last)) return
  event.preventDefault()
  const target = event.shiftKey ? last : first
  target.focus()
}

function readPosition() {
  if (!body.value) return
  offset.value = body.value.scrollTop
  viewport.value = body.value.clientHeight
}
watch(body, (el, _, cleanup) => {
  if (!el) return
  const observer = new ResizeObserver(readPosition)
  observer.observe(el)
  cleanup(() => { observer.disconnect() })
  readPosition()
})
function backToTop() {
  body.value?.scrollTo(0, 0)
  offset.value = 0
}
watch(filter, backToTop)
function clearSearch(event: KeyboardEvent) {
  if (!query.value) return
  event.stopPropagation()
  event.preventDefault()
  query.value = ''
}
const listRevision = ref(0)
function handleListUpdate(ids: string[]) {
  if (playInfo.playerListId && ids.includes(playInfo.playerListId)) listRevision.value++
}
onMounted(() => { window.app_event.on('myListUpdate', handleListUpdate) })
onBeforeUnmount(() => { window.app_event.off('myListUpdate', handleListUpdate) })
const mode = computed(() => appSetting['player.togglePlayMethod'])
const random = computed(() => mode.value === 'random' && Boolean(playInfo.playerListId))
// Cache eligibility across track changes. Rotate by index without copying the playlist.
const playlist = computed(() => {
  void listRevision.value
  const id = playInfo.playerListId
  if (!queueOpen.value || !id || !['list', 'listLoop'].includes(mode.value)) return []
  return getList(id)
})
const playable = computed(() => {
  void listRevision.value
  const indices: number[] = []
  playlist.value.forEach((track, index) => {
    if ('metadata' in track ? track.status === 'completed' : assertApiSupport(track.source)) indices.push(index)
  })
  return indices
})
const rotation = computed(() => {
  const current = playInfo.playerPlayIndex
  const indices = playable.value
  let left = 0
  let right = indices.length
  while (left < right) {
    const mid = (left + right) >>> 1
    if (indices[mid] <= current) left = mid + 1
    else right = mid
  }
  const wrap = mode.value === 'listLoop' ? left - Number(left > 0 && indices[left - 1] === current) : 0
  return { first: left, count: indices.length - left + wrap }
})
const nextIndex = (index: number) => playable.value[(rotation.value.first + index) % playable.value.length]
const matches = (track: QueueTrack) => {
  const song = asSong(track)
  return [song.name, song.singer, song.meta.albumName].some(text => text?.toLowerCase().includes(filter.value))
}
const results = computed(() => {
  if (!filter.value || !queueOpen.value) return null
  const later: number[] = []
  const next: number[] = []
  tempPlayList.forEach((entry, i) => { if (matches(entry.musicInfo)) later.push(i) })
  for (let i = 0; i < rotation.value.count; i++) {
    const index = nextIndex(i)
    if (matches(playlist.value[index])) next.push(index)
  }
  return { later, next }
})
const laterCount = computed(() => results.value?.later.length ?? tempPlayList.length)
const nextCount = computed(() => results.value?.next.length ?? rotation.value.count)
const total = computed(() => laterCount.value + nextCount.value)
const nextStart = computed(() => laterCount.value ? labelHeight + laterCount.value * rowHeight : 0)
const height = computed(() => nextStart.value + (nextCount.value ? labelHeight + nextCount.value * rowHeight : 0))
const rowTop = (position: number) => position * rowHeight + labelHeight + (laterCount.value && position >= laterCount.value ? labelHeight : 0)
const rows = computed(() => {
  const start = Math.max(0, Math.floor(offset.value / rowHeight) - 6)
  const end = Math.min(total.value, Math.ceil((offset.value + viewport.value) / rowHeight) + 5)
  const visible = []
  for (let position = start; position < end; position++) {
    const later = position < laterCount.value
    const relative = position - laterCount.value
    const index = later ? results.value?.later[position] ?? position : results.value?.next[relative] ?? nextIndex(relative)
    const track = later ? tempPlayList[index].musicInfo : playlist.value[index]
    visible.push({ key: position + ':' + track.id, position, later, index, top: rowTop(position), track, song: asSong(track) })
  }
  return visible
})

async function focusRow(position: number, remove = false) {
  const el = body.value
  if (!el || !total.value) {
    closeButton.value?.focus()
    return
  }
  position = Math.max(0, Math.min(total.value - 1, position))
  const top = rowTop(position)
  if (top < el.scrollTop) el.scrollTop = top
  else if (top + rowHeight > el.scrollTop + el.clientHeight) el.scrollTop = top + rowHeight - el.clientHeight
  readPosition()
  await nextTick()
  const row = el.querySelector<HTMLElement>(`[data-position="${position}"]`)
  const target = row?.querySelector<HTMLButtonElement>(remove ? '.lx-queue-remove' : '.lx-queue-track')
  ;(target ?? row?.querySelector('button') ?? closeButton.value)?.focus({ preventScroll: true })
}
function endDrag() {
  dragIndex = -1
  dropIndex.value = -1
}
function startDrag(event: DragEvent, index: number) {
  if (filter.value || index >= laterCount.value) {
    event.preventDefault()
    return
  }
  dragIndex = index
  event.dataTransfer?.setData('text/plain', String(index))
}
function dragOver(event: DragEvent, index: number) {
  if (dragIndex < 0 || index >= laterCount.value) return
  event.preventDefault()
  dropIndex.value = index
}
function move(from: number, to: number) {
  endDrag()
  if (filter.value || from < 0 || from >= tempPlayList.length || to < 0 || to >= tempPlayList.length || from === to) return
  const [entry] = tempPlayList.splice(from, 1)
  tempPlayList.splice(to, 0, entry)
  void focusRow(to)
}
function step(event: KeyboardEvent, position: number, direction: number) {
  if (event.altKey) move(position, position + direction)
  else void focusRow(position + direction)
}
async function removeLater(index: number, position: number) {
  removeTempPlayList(index)
  await nextTick()
  await focusRow(position, true)
}

function playLater(index: number) {
  const entry = tempPlayList[index]
  if (!entry) return
  const keepPlaying = Boolean(playMusicInfo.musicInfo)
  removeTempPlayList(index)
  addTempPlayList([{ listId: entry.listId, musicInfo: entry.musicInfo, isTop: true }])
  if (keepPlaying) void playNext()
}

function playFromList(song: QueueTrack) {
  if (playInfo.playerListId) playListById(playInfo.playerListId, song.id)
}
</script>

<style lang="less">
.lx-queue-mask { position: absolute; inset: 0; z-index: 6; background: #0e1d323d; }
.lx-queue {
  --lx-material: var(--lx-glass-panel);
  --lx-material-solid: var(--lx-canvas, var(--color-content-background));
  --lx-material-blur: 23px;
  position: absolute;
  z-index: 7;
  inset-block: 16px;
  inset-inline-end: 16px;
  width: clamp(308px, 33vw, 408px);
  box-sizing: border-box;
  padding: 15px 15px 17px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 13px;
  border: 1px solid var(--lx-glass-divider);
  box-shadow: 0 8px 26px var(--lx-glass-shadow);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateX(22px);
  transition: opacity 180ms ease-out, transform 185ms var(--lx-ease), visibility 0s linear 185ms;
  &.lx-queue-open {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    transform: none;
    transition: opacity 230ms ease-out, transform 270ms var(--lx-ease);
  }
}
.lx-queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  h2 { font-size: 18px; font-weight: 680; }
}
.lx-queue-label {
  margin: 15px 0 5px;
  color: var(--lx-faint);
  font-size: 12px;
  font-weight: 620;
  span { margin-inline-start: 4px; font-variant-numeric: tabular-nums; }
}
.lx-queue-track {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 5px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--lx-text);
  cursor: pointer;
  text-align: start;
  &:hover { background: var(--lx-hover); }
  &.lx-current { flex: none; background: var(--lx-selected); color: var(--lx-accent); }
  .lx-artwork { width: 38px; height: 38px; border-radius: 6px; }
  > span:not(.lx-artwork) { flex: 1; min-width: 0; }
  strong, small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  strong { font-size: 13px; font-weight: 650; }
  small { color: var(--lx-muted); font-size: 11.5px; }
}
.lx-queue-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 4px -5px 0;
  padding: 0 5px 5px;
  button:focus-visible { outline-offset: -2px; }
}
.lx-queue-row {
  display: flex;
  align-items: center;
  .lx-queue-track { flex: 1; min-width: 0; }
  .lx-queue-remove { width: 30px; height: 30px; }
  .lx-queue-remove svg { width: 16px; height: 16px; }
}
 .lx-queue-tools {
  display: flex; align-items: center; gap: 6px; margin-top: 10px;
  label { display: flex; align-items: center; flex: 1; min-width: 0; gap: 7px; padding: 0 10px; height: 32px; background: var(--lx-subtle); border-radius: 8px; color: var(--lx-muted); }
  label:focus-within { box-shadow: inset 0 0 0 1px var(--lx-accent); }
  svg { width: 15px; height: 15px; }
  input { flex: 1; min-width: 0; font-size: 13px; color: var(--lx-text); border: 0; background: transparent; }
  small { font-variant-numeric: tabular-nums; font-size: 12px; }
}
.lx-queue-space {
  position: relative;
  > .lx-queue-label, > .lx-queue-row { position: absolute; inset-inline: 0; top: 0; margin: 0; }
  > .lx-queue-label { line-height: 32px; }
  > .lx-queue-row { height: 56px; }
  .lx-queue-drop { box-shadow: inset 0 2px var(--lx-accent); }
  .lx-queue-grip { flex: none !important; cursor: grab; color: var(--lx-faint); }
  img { -webkit-user-drag: none; }
}
.lx-queue-start {
  min-height: 84%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  gap: 10px;
  color: var(--lx-muted);
  svg { width: 32px; height: 32px; color: var(--lx-accent); }
  strong { font-size: 15px; color: var(--lx-text); }
  p { max-width: 24ch; font-size: 13px; line-height: 1.6; }
}
.lx-queue-empty { color: var(--lx-muted); font-size: 13px; padding-block: 8px; }
</style>
