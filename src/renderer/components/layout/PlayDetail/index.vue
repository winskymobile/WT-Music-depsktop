<template>
  <Transition name="lx-focus">
    <section
      v-if="isShowPlayerDetail"
      class="lx-focus-page"
      :class="{ 'lx-focus-comments-open': isShowPlayComment }"
      :aria-label="$t('lx_ui_now_playing')"
      :style="{ '--lx-focus-art': artworkBackground(musicInfo.pic) }"
      @contextmenu="handleContextMenu"
    >
      <Teleport to="#lx-now-playing-actions">
        <div class="lx-focus-tools">
          <common-sound-effect-btn />
          <common-playback-rate-btn />
          <button type="button" class="lx-icon-button" :aria-pressed="appSetting['player.audioVisualization']" :aria-label="$t('audio_visualization')" :title="$t('audio_visualization')" @click="toggleAudioVisualization">
            <Icon name="wave" />
          </button>
          <button type="button" class="lx-icon-button" :aria-pressed="isShowLrcSelectContent" :aria-label="$t('lyric__select')" :title="$t('lyric__select')" @click="setShowPlayLrcSelectContentLrc(!isShowLrcSelectContent)">
            <Icon name="copy" />
          </button>
          <button ref="lyricButton" type="button" class="lx-icon-button" :aria-expanded="showLyricOptions" :title="$t('setting__play_detail')" :aria-label="$t('setting__play_detail')" @click.stop="showLyricOptions = !showLyricOptions">
            <Icon name="typography" />
          </button>
          <base-popup v-model:visible="showLyricOptions" :btn-el="lyricButton">
            <dl v-if="showLyricOptions" class="lx-lyric-options"><SettingPlayDetail /></dl>
          </base-popup>
          <button type="button" class="lx-icon-button" :aria-pressed="isShowPlayComment" :aria-label="$t('comment__show')" :title="$t('comment__show')" @click="setShowPlayComment(!isShowPlayComment)">
            <Icon name="comment" />
          </button>
        </div>
      </Teleport>
      <div class="lx-focus-content">
        <PlayBar immersive />
        <section class="lx-lyric-pane" :aria-label="$t('lx_ui_lyrics')">
          <LyricPlayer class="lx-desktop-lyric" />
          <p v-if="!lyric.lines.length" class="lx-lyric-status" role="status">{{ statusText || $t('lx_ui_no_lyrics') }}</p>
        </section>
      </div>
      <MusicComment
        v-show="isShowPlayComment"
        class="lx-detail-comments lx-glass"
        :show="isShowPlayComment" :music-info="playMusicInfo.musicInfo"
        @close="setShowPlayComment(false)"
      />
      <common-audio-visualizer v-if="appSetting['player.audioVisualization']" class="lx-detail-visualizer" />
    </section>
  </Transition>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from '@common/utils/vueTools'
import { useI18n } from '@root/lang'
import { isFullscreen } from '@renderer/store'
import { setShowPlayerDetail, setShowPlayComment, setShowPlayLrcSelectContentLrc } from '@renderer/store/player/action'
import { isShowLrcSelectContent, isShowPlayComment, isShowPlayerDetail, musicInfo, playMusicInfo, statusText } from '@renderer/store/player/state'
import { lyric } from '@renderer/store/player/lyric'
import { appSetting, saveMediaDeviceId, setEnableAudioVisualization } from '@renderer/store/setting'
import { dialog } from '@renderer/plugins/Dialog'
import { setMediaDeviceId } from '@renderer/plugins/player'
import PlayBar from '../PlayBar/index.vue'
import SettingPlayDetail from '@renderer/views/Setting/components/SettingPlayDetail.vue'
import Icon from '../../music-ui/Icon.vue'
import { artworkBackground } from '../../music-ui/artwork'
import { useCoverFlight } from '../../music-ui/useCoverFlight'
import { registerAutoHideMounse, unregisterAutoHideMounse } from './autoHideMounse'
import LyricPlayer from './LyricPlayer.vue'
import MusicComment from './components/MusicComment/index.vue'

const t = useI18n()
const showLyricOptions = ref(false)
const lyricButton = ref<HTMLButtonElement | null>(null)
let lastRightClick = 0
let trigger: HTMLElement | undefined
useCoverFlight()

watch([isShowPlayerDetail, isFullscreen], ([visible, fullscreen]) => {
  if (visible && fullscreen) registerAutoHideMounse()
  else unregisterAutoHideMounse()
})
onBeforeUnmount(unregisterAutoHideMounse)

watch(isShowPlayerDetail, async visible => {
  if (visible) trigger = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
  else {
    showLyricOptions.value = false
    setShowPlayComment(false)
    setShowPlayLrcSelectContentLrc(false)
  }
  await nextTick()
  if (visible !== isShowPlayerDetail.value) return
  if (visible) document.querySelector<HTMLButtonElement>('.lx-close-detail')?.focus({ preventScroll: true })
  else {
    // The compact player is remounted when the detail view closes.
    const selector = trigger?.id === 'lx-lyrics-toggle' ? '#lx-lyrics-toggle' : '#player .lx-now-track'
    const target = trigger?.isConnected && trigger !== document.body ? trigger : document.querySelector<HTMLElement>(selector)
    if (target && !target.closest('[inert]')) target.focus({ preventScroll: true })
    trigger = undefined
  }
}, { flush: 'sync' })

function hide() { setShowPlayerDetail(false) }
function handleContextMenu() {
  const now = performance.now()
  if (now - lastRightClick < 400) {
    lastRightClick = 0
    hide()
  } else lastRightClick = now
}
async function toggleAudioVisualization() {
  const enable = !appSetting['player.audioVisualization']
  if (enable && appSetting['player.mediaDeviceId'] !== 'default') {
    const confirmed = await dialog.confirm({
      message: t('setting__player_audio_visualization_tip'),
      cancelButtonText: t('cancel_button_text'),
      confirmButtonText: t('confirm_button_text'),
    })
    if (!confirmed) return
    await setMediaDeviceId('default').catch(error => error)
    saveMediaDeviceId('default')
  }
  setEnableAudioVisualization(enable)
}
</script>

<style lang="less">
.lx-focus-page {
  --color-font: #fff;
  --color-font-label: #e0d5e9;
  --color-450: #ffffff80;
  --color-400: #d2c4df;
  --color-primary-dark-200: #fff;
  --color-primary-dark-100: #eadbef;
  --color-primary: #fff;
  position: relative;
  grid-area: 1 / 1 / -1 / -1;
  z-index: 2;
  isolation: isolate;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 0;
  color: #fff;
  background: linear-gradient(145deg, #334668, #192b49 45%, #40303c);
  overflow: hidden;
  &::before, &::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  &::before {
    z-index: -2;
    inset: -32px;
    background: var(--lx-focus-art) center 55% / cover no-repeat;
    filter: blur(65px) saturate(1.25);
    opacity: .66;
  }
  &::after { z-index: -1; background: linear-gradient(#161a344f, #111b32a8); }
}
.lx-focus-tools {
  display: flex;
  align-items: center;
  gap: inherit;
  -webkit-app-region: no-drag;
}
.lx-now-playing-actions {
  -webkit-app-region: no-drag;
  .lx-focus-tools > button > svg, .lx-focus-tools > div > button > svg {
    width: 19px;
    height: 19px;
    opacity: 1;
    color: inherit;
  }
  .lx-icon-button, .lx-focus-tools > button, .lx-focus-tools > div > button {
    color: #ffffffed;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    width: 32px;
    height: 32px;
    background: transparent;
    border-radius: 8px;
    &[aria-pressed="true"], &[aria-expanded="true"], &:hover:not(:disabled) { background: #ffffff22; color: white; }
  }
  .lx-focus-tools > div > button { min-width: 32px; width: auto; }
}
.lx-lyric-options {
  padding: 16px;
  font-size: 13px;
  color: var(--lx-text);
  dt, h3 { font-size: 14px; font-weight: 620; margin-bottom: 8px; }
  dd + dd { margin-top: 12px; }
  .gap-top { margin-top: 6px; }
  .gap-left { margin-right: 9px; }
}
.lx-focus-content {
  display: grid;
  align-items: center;
  grid-template-columns: min(28vw, 43vh, 460px) minmax(0, 1fr);
  column-gap: 12vw;
  width: 100%;
  height: 100%;
  padding: var(--lx-tool-height) 4vw 2vh 11vw;
}
.lx-focus-cover {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 16px;
  box-shadow: 0 15px 36px #0e0a1a50;
  background: #ffffff21;
  color: #ffffffb3;
  .lx-icon { width: 27%; height: 27%; }
}
.lx-lyric-pane {
  position: relative;
  min-height: 0;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 72vh;
  .lx-desktop-lyric { flex: 1; min-height: 0; }
}
.lx-lyric-status { position: absolute; inset: 45% 0 auto; font-size: 15px; color: #ffffffa8; pointer-events: none; }
.lx-detail-comments {
  --lx-material: rgb(39 30 58 / 92%);
  --lx-material-solid: #27202f;
  position: absolute;
  z-index: 2;
  inset-block: calc(var(--lx-tool-height) + 58px) 10px;
  inset-inline-end: 12px;
  border-radius: 12px;
  padding: 14px;
  color: #fff;
}
.lx-detail-visualizer { pointer-events: none; }
.lx-focus-enter-active {
  transition: opacity 205ms var(--lx-ease);
  .lx-focus-content { animation: lx-detail-arrive 160ms var(--lx-ease) 105ms both; }
}
.lx-focus-leave-active {
  pointer-events: none;
  transition: opacity 165ms var(--lx-ease) 62ms;
  .lx-focus-content, .lx-focus-tools { animation: lx-detail-depart 85ms var(--lx-ease) both; }
}
.lx-focus-enter-from, .lx-focus-leave-to { opacity: 0; }
@keyframes lx-detail-arrive { from { opacity: 0; } to { opacity: 1; } }
@keyframes lx-detail-depart { from { opacity: 1; } to { opacity: 0; } }
.lx-art-in-flight { visibility: hidden; }
.lx-cover-flight {
  position: fixed;
  z-index: 9;
  transform-origin: top left;
  pointer-events: none;
}
@media (max-height: 640px), (max-width: 925px) {
  .lx-focus-content { column-gap: 9vw; padding-left: 9vw; }
  .lx-now-playing-actions, .lx-focus-tools { gap: 5px; }
}
</style>
