<template>
  <div id="container" class="view-container lx-desktop" :data-lx-dark="dark" :data-lx-custom="isCustom" :data-lx-now-playing="isShowPlayerDetail" :data-lx-settings="isSettingsWorkspace" @keydown.capture="handleShortcut">
    <layout-aside id="left" :inert="isImmersive" :aria-hidden="isImmersive" />
    <layout-toolbar id="toolbar" :inert="isSettingsWorkspace" :can-back="canBack" :can-forward="canForward" :dark="dark" @toggle-theme="toggle" />
    <div id="right" :inert="isImmersive">
      <layout-view id="view" :direction="direction" />
    </div>
    <layout-play-detail />
    <layout-play-bar v-if="!isShowPlayerDetail" id="player" :inert="isSettingsWorkspace" />
    <div v-if="isSettingsWorkspace" class="lx-settings-overlay" @click.self="leaveSettings">
      <router-view @dismiss="leaveSettings" />
    </div>
    <PlaybackQueue />
    <layout-icons />
    <layout-change-log-modal />
    <layout-update-modal />
    <layout-pact-modal />
    <layout-sync-mode-modal />
    <layout-sync-auth-code-modal />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted } from '@common/utils/vueTools'
import { useRoute, useRouter } from '@common/utils/vueRouter'
import { setShowPlayerDetail, setShowPlayComment } from '@renderer/store/player/action'
import { closeQueue, queueOpen } from './components/music-ui/queue'
import { isShowPlayerDetail, isShowPlayComment } from '@renderer/store/player/state'
import PlaybackQueue from './components/music-ui/PlaybackQueue.vue'
import { useDesktopTheme } from './components/music-ui/useDesktopTheme'
import { useRouteHistory } from './components/music-ui/useRouteHistory'
import { createScrollbarVisibility } from './components/music-ui/scrollbarVisibility'
// import BubbleCursor from '@common/utils/effects/cursor-effects/bubbleCursor'
// import '@common/utils/effects/snow.min'
import useApp from '@renderer/core/useApp'

useApp()
const { dark, isCustom, toggle } = useDesktopTheme()
const router = useRouter()
const route = useRoute()
const { canBack, canForward, direction } = useRouteHistory(router)
const isSettingsWorkspace = computed(() => route.name === 'Setting')
const isImmersive = computed(() => isShowPlayerDetail.value || isSettingsWorkspace.value)
const removeRouteHook = router.afterEach((to, from, failure) => {
  if (!failure && to.name === 'Setting' && queueOpen.value) closeQueue()
  if (!failure && to.fullPath !== from.fullPath && isShowPlayerDetail.value) setShowPlayerDetail(false)
})
onBeforeUnmount(removeRouteHook)
let stopScrollbarVisibility = null

function leaveSettings() {
  if (canBack.value) router.back()
  else void router.replace({ name: 'Search' })
}

function handleShortcut(event) {
  if (isSettingsWorkspace.value && event.key === 'Escape' && !event.target.closest('input, textarea, select, .ignore-esc') &&
    !window.lx.isEditingHotKey && !document.querySelector('#root.show-modal, #view.show-modal, #root > ul[role="toolbar"][aria-hidden="false"]')) {
    event.preventDefault()
    event.stopPropagation()
    leaveSettings()
    return
  }
  const viewHasModal = Boolean(document.querySelector('#root.show-modal, #view.show-modal, [role="dialog"][aria-modal="true"]'))
  if (viewHasModal || window.lx.isEditingHotKey) return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    const field = document.querySelector('.lx-sidebar-search input')
    field?.focus()
    field?.select()
    return
  }
  if (event.key !== 'Escape' || event.target.closest('input, textarea, select, .ignore-esc')) return
  if (document.querySelector('#root > ul[role="toolbar"][aria-hidden="false"]')) return
  if (queueOpen.value) closeQueue()
  else if (isShowPlayComment.value) setShowPlayComment(false)
  else if (isShowPlayerDetail.value) setShowPlayerDetail(false)
  else return
  event.preventDefault()
  event.stopPropagation()
}

onMounted(() => {
  document.getElementById('root').style.display = 'block'
  stopScrollbarVisibility = createScrollbarVisibility(document.getElementById('root'))

  // const styles = getComputedStyle(document.documentElement)
  // window.lxData.bubbleCursor = new BubbleCursor({
  //   fillStyle: styles.getPropertyValue('--color-primary-alpha-900'),
  //   strokeStyle: styles.getPropertyValue('--color-primary-alpha-700'),
  // })
})
onBeforeUnmount(() => { stopScrollbarVisibility?.() })

// onBeforeUnmount(() => {
//   window.lxData.bubbleCursor?.destroy()
// })

</script>


<style lang="less">
@import './assets/styles/index.less';
@import './assets/styles/layout.less';
@import './assets/styles/music-desktop.less';

html {
  height: 100vh;
}
html, body {
  // overflow: hidden;
  box-sizing: border-box;
}

body {
  user-select: none;
  height: 100%;
}
#root {
  height: 100%;
  position: relative;
  overflow: hidden;
  color: var(--color-font);
  background: var(--background-image) var(--background-image-position) no-repeat;
  background-size: var(--background-image-size);
  transition: background-color @transition-normal;
  background-color: var(--color-content-background);
  box-sizing: border-box;
}

.disableAnimation * {
  transition: none !important;
  animation: none !important;
}

.transparent {
  background: transparent;
  padding: @shadow-app;

  #body { border-radius: @radius-border; }
  #root {
    box-shadow: 0 0 @shadow-app rgba(0, 0, 0, .5);
    border-radius: @radius-border;
  }
}

.disableTransparent {
  background-color: var(--color-content-background);
  &.linux #body { border: 1px solid var(--color-primary-light-500); }
  &.windows:not(.windows-11, .fullscreen) #body { border-top: 1px solid #aaa; }
}
.fullscreen { background-color: var(--color-content-background); }

#container {
  --lx-scrollbar-track: transparent;
  display: grid;
  grid-template-columns: var(--lx-side-width) minmax(0, 1fr);
  grid-template-rows: var(--lx-tool-height) minmax(0, 1fr) var(--lx-player-height);
  position: relative;
  isolation: isolate;
  height: 100%;
  background: var(--lx-canvas);
}

#left {
  grid-area: 1 / 1 / 3 / 2;
  z-index: 3;
}
#right {
  grid-area: 1 / 2 / -1 / -1;
  position: relative;
  z-index: 1;
  isolation: isolate;
  min-width: 0;
  min-height: 0;
}
#toolbar {
  grid-area: 1 / 2 / 2 / -1;
  z-index: 4;
}
#player {
  grid-area: 3 / 1 / 4 / -1;
  z-index: 5;
}
#view {
  position: absolute;
  inset: 0;
}
#container[data-lx-now-playing="true"] {
  grid-template-columns: minmax(0, 1fr);
  color-scheme: dark;
}
#container[data-lx-now-playing="true"] #right,
#container[data-lx-now-playing="true"] #toolbar {
  --lx-text: #fff;
  --lx-muted: #f2edf7;
  --lx-faint: rgb(255 255 255 / 76%);
  --lx-accent: #fff;
  --lx-on-accent: #211b35;
  --lx-range: rgb(255 255 255 / 34%);
  --lx-hover: rgb(255 255 255 / 11%);
  --lx-selected: rgb(255 255 255 / 17%);
  --lx-line: rgb(255 255 255 / 17%);
  --lx-sidebar: rgb(35 29 47 / 50%);
  --lx-glass-bar: rgb(35 29 47 / 56%);
}
#container[data-lx-now-playing="true"] #left { display: none; }
#container[data-lx-now-playing="true"] #right {
  grid-area: 1 / 1 / -1 / -1;
}
#container[data-lx-now-playing="true"] #toolbar {
  grid-area: 1 / 1 / 2 / -1;
}
#container[data-lx-now-playing="true"] .lx-toolbar {
  background: transparent !important;
  border-bottom-color: transparent;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
#container[data-lx-now-playing="true"] .lx-sidebar { backdrop-filter: blur(16px) saturate(1.12); }
.lx-settings-overlay {
  position: absolute;
  inset: 0;
  z-index: 8;
  display: grid;
  place-items: center;
  background: rgb(14 26 39 / 32%);
  backdrop-filter: blur(4px);
}
.view-container {
  transition: opacity @transition-normal;
}
#root.show-modal > .view-container {
  opacity: .9;
}
#view.show-modal > .view-container {
  opacity: .2;
}

</style>

