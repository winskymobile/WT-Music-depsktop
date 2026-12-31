<template>
  <footer
    :class="immersive ? 'lx-focus-album' : 'lx-player lx-glass'"
    :aria-label="$t('lx_ui_now_playing')"
    :data-progress-style="appSetting['common.playBarProgressStyle']"
  >
    <Artwork v-if="immersive" id="lx-detail-cover" class="lx-focus-cover" :src="musicInfo.pic" />
    <div class="lx-now">
      <div v-if="immersive" class="lx-now-copy">
        <h1 class="lx-ellipsize" :title="musicInfo.name">{{ musicInfo.name }}</h1>
        <p class="lx-ellipsize" :title="artistAndAlbum">{{ artistAndAlbum }}</p>
      </div>
      <button
        v-else
        type="button" class="lx-now-track" :disabled="!playMusicInfo.musicInfo"
        :aria-label="$t(isShowPlayerDetail ? 'lx_ui_close_detail' : 'lx_ui_open_detail')"
        :title="$t('player__pic_tip')" @click="toggleDetail" @contextmenu.prevent="locate"
      >
        <span class="lx-now-cover">
          <Artwork id="lx-mini-cover" :src="musicInfo.pic" />
          <span class="lx-now-cover-action"><Icon :name="isShowPlayerDetail ? 'down' : 'up'" /></span>
        </span>
        <span class="lx-now-copy">
          <strong :title="title">{{ musicInfo.name || $t('lx_ui_idle') }}</strong>
          <small :title="status || musicInfo.singer">{{ status || musicInfo.singer }}</small>
        </span>
      </button>
      <button
        type="button" class="lx-icon-button lx-favorite" :disabled="!track"
        :aria-pressed="favorite" :aria-label="$t(favorite ? 'lx_ui_remove_favorite' : 'list__collect')"
        :title="$t(favorite ? 'lx_ui_remove_favorite' : 'list__collect')" @click="toggleFavorite"
      >
        <Icon :name="favorite ? 'liked' : 'heart'" />
      </button>
    </div>

    <div class="lx-transport">
      <div class="lx-transport-buttons">
        <button
          type="button" class="lx-icon-button lx-secondary-play" :aria-pressed="mode === 'random'" :title="$t('player__play_toggle_mode_random')"
          :aria-label="$t('player__play_toggle_mode_random')" @click="toggleNextPlayMode(mode === 'random' ? 'listLoop' : 'random')"
        >
          <Icon name="shuffle" />
        </button>
        <button type="button" class="lx-icon-button lx-skip" :title="$t('player__prev')" :aria-label="$t('player__prev')" @click="playPrev()">
          <Icon name="prev" />
        </button>
        <button
          type="button" class="lx-icon-button lx-play-toggle" :title="$t(isPlay ? 'player__pause' : 'player__play')"
          :aria-label="$t(isPlay ? 'player__pause' : 'player__play')" @click="togglePlay"
        >
          <Icon :name="isPlay ? 'pause' : 'play'" />
        </button>
        <button type="button" class="lx-icon-button lx-skip" :title="$t('player__next')" :aria-label="$t('player__next')" @click="playNext()">
          <Icon name="next" />
        </button>
        <button
          ref="modeButton" type="button" class="lx-icon-button lx-secondary-play" :aria-pressed="mode === 'singleLoop' || mode === 'listLoop'"
          :title="nextTogglePlayName" :aria-label="nextTogglePlayName" @click.stop="showModes = !showModes" @contextmenu.prevent="showModes = !showModes"
        >
          <Icon :name="mode === 'singleLoop' ? 'repeatOne' : 'repeat'" />
        </button>
        <base-popup v-model:visible="showModes" :btn-el="modeButton">
          <div v-if="showModes" class="lx-play-popup">
            <button v-for="item in modes" :key="item.id" type="button" :aria-pressed="mode === item.id" @click="chooseMode(item.id)">
              <Icon :name="item.icon" />{{ $t(item.label) }}
            </button>
          </div>
        </base-popup>
      </div>
      <div class="lx-play-time">
        <span>{{ formatDesktopTime(position) }}</span>
        <div v-if="immersive" class="lx-seek-bars" aria-hidden="true">
          <i v-for="(height, i) in divisions" :key="i" :style="{ height: height + '%', opacity: i * 100 < seekFill * divisions.length ? 1 : 0.33 }" />
        </div>
        <input
          class="lx-range lx-seek" type="range" :aria-label="$t('lx_ui_seek')" :disabled="!playProgress.maxPlayTime"
          min="0" :max="playProgress.maxPlayTime || 1" step="0.25" :value="position"
          :aria-valuetext="formatDesktopTime(position) + ' / ' + formatDesktopTime(playProgress.maxPlayTime)"
          :style="{ '--lx-fill': seekFill + '%' }" @input="previewSeek" @change="seek" @blur="previewTime = null"
        >
        <span>{{ formatDesktopTime(playProgress.maxPlayTime) }}</span>
      </div>
    </div>

    <div class="lx-player-tools">
      <div class="lx-volume">
        <button
          type="button" class="lx-icon-button" :aria-pressed="isMute" :aria-label="$t(isMute ? 'lx_ui_unmute' : 'lx_ui_mute')"
          :title="$t(isMute ? 'lx_ui_unmute' : 'lx_ui_mute')" @click="saveVolumeIsMute(!isMute)" @wheel.prevent="wheelVolume"
        >
          <Icon :name="isMute || volume === 0 ? 'mute' : 'volume'" />
        </button>
        <input
          class="lx-range" type="range" :aria-label="$t('player__volume')" min="0" max="1" step=".01" :value="volume"
          :style="{ '--lx-fill': (isMute ? 0 : volume * 100) + '%' }" @input="changeVolume"
        >
      </div>
      <button
        v-if="!immersive" id="lx-lyrics-toggle" type="button" class="lx-icon-button" :disabled="!playMusicInfo.musicInfo" :aria-pressed="isShowPlayerDetail"
        :aria-label="$t('lx_ui_lyrics')" :title="$t('lx_ui_lyrics')" @click="toggleDetail"
      >
        <span v-if="$t('lx_ui_lyrics_symbol').length === 1" class="lx-lyrics-symbol">{{ $t('lx_ui_lyrics_symbol') }}</span>
        <Icon v-else name="lyrics" />
      </button>
      <Teleport to="#lx-now-playing-actions" :disabled="!immersive">
        <button
          id="lx-queue-toggle" type="button" class="lx-icon-button" :aria-expanded="queueOpen" aria-controls="lx-play-queue"
          :aria-label="$t('lx_ui_queue')" :title="$t('lx_ui_queue')" @click="toggleQueue"
        >
          <Icon name="queue" />
        </button>
        <button ref="moreButton" type="button" class="lx-icon-button" :aria-expanded="showMore" :aria-label="$t('lx_ui_more')" :title="$t('lx_ui_more')" @click.stop="showMore = !showMore">
          <Icon name="more" />
        </button>
        <base-popup v-model:visible="showMore" :btn-el="moreButton">
          <div v-if="showMore" class="lx-play-popup">
            <button type="button" :disabled="!playMusicInfo.musicInfo" @click="addToList">
              <Icon name="plus" />{{ $t('player__add_music_to') }}
            </button>
            <button type="button" :aria-pressed="appSetting['desktopLyric.enable']" @click="toggleDesktopLyric" @contextmenu.prevent="toggleLockDesktopLyric">
              <Icon name="speaker" />{{ toggleDesktopLyricBtnTitle }}
            </button>
            <button type="button" :disabled="!canLocate" @click="locate">
              <Icon name="location" />{{ $t('lx_ui_locate') }}
            </button>
            <button type="button" :disabled="!title" @click="copy">
              <Icon name="copy" />{{ $t('lx_ui_copy_track') }}
            </button>
          </div>
        </base-popup>
      </Teleport>
    </div>

    <common-list-add-modal v-model:show="showAdd" :music-info="playMusicInfo.musicInfo" />
  </footer>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from '@common/utils/vueTools'
import { useRouter } from '@common/utils/vueRouter'
import { clipboardWriteText } from '@common/utils/electron'
import { LIST_IDS } from '@common/constants'
import { playNext, playPrev, togglePlay } from '@renderer/core/player'
import { addListMusics, getListMusics, removeListMusics } from '@renderer/store/list/action'
import { loveList } from '@renderer/store/list/state'
import { setShowPlayerDetail } from '@renderer/store/player/action'
import { playProgress } from '@renderer/store/player/playProgress'
import { isPlay, isShowPlayerDetail, musicInfo, playInfo, playMusicInfo, statusText } from '@renderer/store/player/state'
import { isMute, volume } from '@renderer/store/player/volume'
import { appSetting, saveVolumeIsMute } from '@renderer/store/setting'
import { formatMusicName } from '@renderer/utils'
import useNextTogglePlay from '@renderer/utils/compositions/useNextTogglePlay'
import useToggleDesktopLyric from '@renderer/utils/compositions/useToggleDesktopLyric'
import Artwork from '../../music-ui/Artwork.vue'
import Icon from '../../music-ui/Icon.vue'
import { formatDesktopTime } from '../../music-ui/artwork'
import { closeQueue, queueOpen } from '../../music-ui/queue'

defineProps({ immersive: Boolean })
const artistAndAlbum = computed(() => [musicInfo.singer, musicInfo.album].filter(Boolean).join('　/　'))
// Decorative divisions on the seek track. Playback time is always read from the player.
const divisions = Array.from({ length: 131 }, (_, i) => 12 + Math.abs(Math.sin(i * 0.17) * Math.sin(i * 0.61) + Math.cos(i * 0.32) * 0.45) * 48 + Math.abs(Math.sin(i * 7.11)) * 13)
const router = useRouter()
const favoriteSongs = shallowRef<LX.Music.MusicInfo[]>([])
const modeButton = ref<HTMLButtonElement | null>(null)
const moreButton = ref<HTMLButtonElement | null>(null)
const showModes = ref(false)
const showMore = ref(false)
const showAdd = ref(false)
const previewTime = ref<number | null>(null)
const mode = computed(() => appSetting['player.togglePlayMethod'])
const position = computed(() => previewTime.value ?? playProgress.nowPlayTime)
const seekFill = computed(() => playProgress.maxPlayTime ? Math.min(100, position.value * 100 / playProgress.maxPlayTime) : 0)
const status = computed(() => isPlay.value ? '' : statusText.value)
const title = computed(() => musicInfo.name ? formatMusicName(appSetting['download.fileName'], musicInfo.name, musicInfo.singer) : '')
const { nextTogglePlayName, toggleNextPlayMode } = useNextTogglePlay()
const { toggleDesktopLyric, toggleDesktopLyricBtnTitle, toggleLockDesktopLyric } = useToggleDesktopLyric()
const track = computed(() => {
  const item = playMusicInfo.musicInfo
  return item && ('metadata' in item ? item.metadata.musicInfo : item)
})
const favorite = computed(() => favoriteSongs.value.some(item => item.id === track.value?.id))
const canLocate = computed(() => Boolean(playMusicInfo.listId && playMusicInfo.listId !== LIST_IDS.DOWNLOAD && playInfo.playIndex >= 0))
const modes = [
  { id: 'listLoop', label: 'player__play_toggle_mode_list_loop', icon: 'repeat' },
  { id: 'random', label: 'player__play_toggle_mode_random', icon: 'shuffle' },
  { id: 'list', label: 'player__play_toggle_mode_list', icon: 'order' },
  { id: 'singleLoop', label: 'player__play_toggle_mode_single_loop', icon: 'repeatOne' },
  { id: 'none', label: 'player__play_toggle_mode_off', icon: 'minus' },
] as const

async function refreshFavorites() {
  favoriteSongs.value = [...await getListMusics(loveList.id)]
}
function handleListUpdate(ids: string[]) {
  if (ids.includes(loveList.id)) void refreshFavorites()
}
onMounted(() => {
  window.app_event.on('myListUpdate', handleListUpdate)
  void refreshFavorites()
})
onBeforeUnmount(() => { window.app_event.off('myListUpdate', handleListUpdate) })
watch(() => musicInfo.id, () => { previewTime.value = null })

function chooseMode(id: LX.AppSetting['player.togglePlayMethod']) {
  toggleNextPlayMode(id)
  showModes.value = false
  modeButton.value?.focus()
}
function toggleDetail() { setShowPlayerDetail(!isShowPlayerDetail.value) }
function toggleQueue() {
  if (queueOpen.value) closeQueue()
  else queueOpen.value = true
}
async function toggleFavorite() {
  const item = track.value
  if (!item) return
  if (favorite.value) await removeListMusics({ listId: loveList.id, ids: [item.id] })
  else await addListMusics(loveList.id, [item])
}
function previewSeek(event: Event) { previewTime.value = Number((event.target as HTMLInputElement).value) }
function seek(event: Event) {
  window.app_event.setProgress(Number((event.target as HTMLInputElement).value))
  previewTime.value = null
}
function changeVolume(event: Event) { window.app_event.setVolume(Number((event.target as HTMLInputElement).value)) }
function wheelVolume(event: Event) {
  window.app_event.setVolume(Math.max(0, Math.min(1, Math.round(volume.value * 100 - (event as WheelEvent).deltaY / 50) / 100)))
}
function locate() {
  showMore.value = false
  if (!canLocate.value) return
  if (isShowPlayerDetail.value) setShowPlayerDetail(false)
  void router.push({ path: '/list', query: { id: playMusicInfo.listId, scrollIndex: playInfo.playIndex } })
}
function copy() {
  showMore.value = false
  clipboardWriteText(title.value)
}
function addToList() {
  showMore.value = false
  showAdd.value = true
}
</script>

<style lang="less">
.lx-player {
  --lx-material: var(--lx-glass-player);
  --lx-material-solid: var(--lx-player);
  --lx-material-blur: 21px;
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(240px, 1.33fr) minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  padding: 0 var(--lx-content-inset);
  border-top: 1px solid var(--lx-glass-divider);
  overflow: hidden;

}
.lx-now, .lx-now-track { display: flex; align-items: center; gap: 8px; min-width: 0; }
.lx-now-track {
  text-align: start;
  color: var(--lx-text);
  background: none;
  border: 0;
  border-radius: 7px;
  padding: 0;
  cursor: pointer;
  &:disabled { cursor: default; }
}
.lx-now-cover {
  width: clamp(43px, 7.1vh, 58px);
  height: clamp(43px, 7.1vh, 58px);
  flex: none;
  position: relative;
  display: block;
  border-radius: 6px;
  overflow: hidden;
  .lx-artwork { width: 100%; height: 100%; border-radius: inherit; }
}
.lx-now-cover-action {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  opacity: 0;
  color: #fff;
  background: #1b172b8f;
  transition: opacity .15s;
}
.lx-now-track:not(:disabled):hover .lx-now-cover-action { opacity: 1; }
.lx-now-copy {
  display: block;
  min-width: 0;
  strong, small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  strong { font-size: 13px; font-weight: 680; }
  small { font-size: 11.5px; color: var(--lx-muted); }
}
.lx-favorite .lx-icon { width: 18px; height: 18px; }
.lx-transport { display: grid; gap: 2px; width: 100%; max-width: 410px; margin-inline: auto; }
.lx-transport-buttons {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: clamp(8px, 1.3vw, 18px);
  .lx-icon-button { width: 32px; height: 32px; }
  .lx-secondary-play .lx-icon { width: 16px; height: 16px; }
  .lx-skip { color: var(--lx-text); }
  .lx-skip .lx-icon, .lx-play-toggle .lx-icon { width: 19px; height: 19px; }
  .lx-play-toggle {
    width: clamp(35px, 5.4vh, 42px);
    height: clamp(35px, 5.4vh, 42px);
    border-radius: 50%;
    background: var(--lx-accent);
    color: var(--lx-on-accent);
    &:hover:not(:disabled) { background: var(--lx-accent); color: var(--lx-on-accent); filter: brightness(1.08); }
  }
}
.lx-play-time {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr) 34px;
  align-items: center;
  gap: 10px;
  font-variant-numeric: tabular-nums;
  color: var(--lx-muted);
  font-size: 10.5px;
  line-height: 1;
  span:last-child { text-align: end; }
}
.lx-player[data-progress-style="mini"] .lx-transport { max-width: 365px; }
.lx-player[data-progress-style="full"] {
  .lx-play-time { position: absolute; inset-inline: 20px; top: 2px; }
  .lx-transport { padding-top: 11px; }
}
.lx-range {
  --lx-slider-fill: var(--lx-accent);
  appearance: none;
  display: block;
  width: 100%;
  min-width: 0;
  height: 19px;
  margin: 0;
  padding: 0;
  background: transparent;
  border-radius: 7px;
  cursor: pointer;
  &:disabled { cursor: default; }
  &::-webkit-slider-runnable-track {
    height: 3px;
    border-radius: 6px;
    background: linear-gradient(to right, var(--lx-slider-fill) var(--lx-fill, 0%), var(--lx-range) var(--lx-fill, 0%));
  }
  &::-webkit-slider-thumb {
    appearance: none;
    width: 9px;
    height: 9px;
    margin-top: -3px;
    border-radius: 50%;
    background: var(--lx-slider-fill);
  }
}
.lx-player-tools { display: flex; justify-content: flex-end; align-items: center; min-width: 0; gap: 5px; }
.lx-volume {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 3px;
  width: min(48%, 106px);
  margin-right: 7px;
  .lx-range { --lx-slider-fill: var(--lx-muted); }
}
.lx-play-popup {
  padding: 3px;
  display: grid;
  text-align: start;
  button {
    min-height: 34px;
    padding: 5px 8px;
    display: flex;
    align-items: center;
    gap: 7px;
    text-align: start;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--lx-text);
    cursor: pointer;
    font-size: 12px;
    &:hover { background: var(--lx-hover); }
    &:disabled { opacity: .4; cursor: default; }
    &[aria-pressed="true"] { color: var(--lx-accent); }
  }
  .lx-icon { width: 17px; height: 17px; }
}
@media (max-height: 640px), (max-width: 925px) {
  .lx-now-cover { width: 42px; height: 42px; }
  .lx-player { gap: 6px; padding-inline: 14px; }
  .lx-player-tools { gap: 2px; }
  .lx-volume { margin-inline-end: 3px; }
}

.lx-lyrics-symbol { font-size: 16px; font-weight: 640; }
.lx-player {
  .lx-now-track { gap: 13px; }
  .lx-now-copy strong { font-size: 14px; }
  .lx-now-copy small { font-size: 12px; margin-top: 3px; }
  .lx-player-tools .lx-icon-button { width: 29px; height: 30px; }
  .lx-volume { padding-right: 11px; border-right: 1px solid var(--lx-line); height: 16px; }
  .lx-volume input::-webkit-slider-thumb { width: 11px; height: 11px; margin-top: -4px; background: white; box-shadow: 0 1px 3px #13203155; }
  .lx-seek:not(:hover, :focus-visible)::-webkit-slider-thumb { opacity: 0; }
}
.lx-now .lx-favorite[aria-pressed="true"] {
  &, &:hover:not(:disabled) { color: var(--lx-favorite); }
}
.lx-focus-album {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: clamp(9px, 1.8vh, 20px);
  .lx-now { justify-content: space-between; margin-top: .8vh; }
  .lx-now-copy h1 { font-size: clamp(18px, 2vw, 28px); line-height: 1.3; font-weight: 660; }
  .lx-now-copy p { margin-top: 4px; font-size: 14px; color: #ffffffab; }
  .lx-icon-button { color: #ffffffe0; &:hover:not(:disabled) { color: #fff; background: #ffffff1a; } }
  .lx-favorite .lx-icon { width: 21px; height: 21px; }
  .lx-transport { gap: clamp(8px, 1.6vh, 16px); max-width: none; }
  .lx-transport-buttons { justify-content: space-between; }
  .lx-skip .lx-icon, .lx-play-toggle .lx-icon { width: 26px; height: 26px; }
  .lx-play-toggle {
    width: clamp(41px, 7vh, 58px);
    height: clamp(41px, 7vh, 58px);
    &, &:hover:not(:disabled) { color: #20263d; background: white; }
  }
  .lx-play-time {
    grid-row: 1;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
    color: #ffffffb3;
    span { grid-row: 2; }
    .lx-seek-bars, .lx-seek { grid-area: 1 / 1 / 2 / -1; height: clamp(18px, 4vh, 35px); }
    .lx-seek-bars { display: flex; align-items: center; justify-content: space-between; }
    .lx-seek-bars i { width: 1px; background: white; border-radius: 1px; }
    .lx-seek { opacity: 0; }
    &:focus-within .lx-seek-bars { outline: 1px solid white; }
  }
  .lx-player-tools { justify-content: center; }
  .lx-volume { width: 53%; margin: 0; }
  .lx-range { --lx-slider-fill: #ffffffbf; --lx-range: #ffffff30; }
  .lx-volume .lx-range:not(:hover, :focus-visible)::-webkit-slider-thumb { opacity: 0; }
}
@media (max-height: 620px) {
  .lx-focus-album { gap: 6px; .lx-now { margin-top: 1px; } }
}

</style>
