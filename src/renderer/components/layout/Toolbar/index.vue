<template>
  <header class="lx-toolbar lx-glass" :class="{ 'lx-toolbar-immersive': isShowPlayerDetail }">
    <div class="lx-toolbar-left">
      <button v-if="!isShowPlayerDetail" type="button" class="lx-icon-button" :disabled="!canBack" :title="$t('back')" :aria-label="$t('back')" @click="goBack">
        <Icon name="left" />
      </button>
      <button v-if="!isShowPlayerDetail" type="button" class="lx-icon-button" :disabled="!canForward" :title="$t('lx_ui_forward')" :aria-label="$t('lx_ui_forward')" @click="router.forward()">
        <Icon name="right" />
      </button>
      <template v-if="isShowPlayerDetail">
        <button type="button" class="lx-icon-button lx-close-detail" :aria-label="$t('lx_ui_close_detail')" :title="$t('lx_ui_close_detail')" @click="goBack">
          <Icon name="down" />
        </button>
        <div class="lx-brand">
          <img class="lx-icon" src="../../../assets/images/wt-ribbon.svg" alt="" aria-hidden="true" draggable="false">
          <strong>WT Music</strong>
        </div>
      </template>
      <div v-else class="lx-breadcrumb">
        <template v-if="!isShowPlayerDetail && route.name === 'SongListDetail'">
          <router-link to="/songList/list">{{ $t('song_list') }}</router-link>
          <Icon name="right" />
        </template>
        <strong class="lx-ellipsize" :title="caption">{{ caption }}</strong>
      </div>
    </div>
    <div class="lx-toolbar-right">
      <div v-show="!isShowPlayerDetail" id="lx-page-actions" />
      <div id="lx-now-playing-actions" class="lx-now-playing-actions" />
      <button v-if="!isShowPlayerDetail" type="button" class="lx-icon-button" :title="themeLabel" :aria-label="themeLabel" @click="$emit('toggle-theme')">
        <Icon :name="dark ? 'sun' : 'moon'" />
      </button>
      <button v-if="isFullscreen && !isShowPlayerDetail" type="button" class="lx-icon-button" :title="$t('fullscreen_exit')" :aria-label="$t('fullscreen_exit')" @click="exitFullscreen">
        <Icon name="collapse" />
      </button>
      <ControlBtns v-else-if="!isShowPlayerDetail && appSetting['common.controlBtnPosition'] !== 'left'" />
    </div>
  </header>
</template>

<script setup>
import { computed } from '@common/utils/vueTools'
import { useRoute, useRouter } from '@common/utils/vueRouter'
import { useI18n } from '@root/lang'
import { isFullscreen } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import { listDetailInfo } from '@renderer/store/songList/state'
import { userLists, defaultList, loveList } from '@renderer/store/list/state'
import { isShowPlayerDetail } from '@renderer/store/player/state'
import { setShowPlayerDetail } from '@renderer/store/player/action'
import { setFullScreen } from '@renderer/utils/ipc'
import ControlBtns from './ControlBtns.vue'
import Icon from '../../music-ui/Icon.vue'

const props = defineProps({ dark: Boolean, canBack: Boolean, canForward: Boolean })
defineEmits(['toggle-theme'])
const route = useRoute()
const router = useRouter()
const t = useI18n()
const pages = { Search: 'search', SongList: 'song_list', Leaderboard: 'leaderboard', List: 'my_list', Download: 'download', Setting: 'setting' }
const caption = computed(() => {
  if (isShowPlayerDetail.value) return t('lx_ui_now_playing')
  if (route.name === 'SongListDetail') return listDetailInfo.info.name ?? t('song_list')
  if (route.name === 'List') {
    if (route.query.id === defaultList.id) return t(defaultList.name)
    if (route.query.id === loveList.id) return t('lx_ui_favorites')
    return userLists.find(list => list.id === route.query.id)?.name ?? t('my_list')
  }
  return route.name in pages ? t(pages[route.name]) : ''
})
const themeLabel = computed(() => t(props.dark ? 'lx_ui_theme_light' : 'lx_ui_theme_dark'))
const goBack = () => {
  if (isShowPlayerDetail.value) setShowPlayerDetail(false)
  else router.back()
}
const exitFullscreen = async() => { isFullscreen.value = await setFullScreen(false) }
</script>

<style lang="less">
.lx-toolbar {
  --lx-material: var(--lx-glass-bar);
  --lx-material-blur: 18px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-inline: max(14px, calc(var(--lx-content-inset) - 4px));
  border-bottom: 1px solid var(--lx-glass-divider);
  -webkit-app-region: drag;
}
.lx-toolbar-left, .lx-toolbar-right, .lx-breadcrumb {
  display: flex;
  align-items: center;
  min-width: 0;
}
.lx-toolbar-right { gap: 8px; flex: none; }
.lx-now-playing-actions { display: flex; align-items: center; min-width: 0; }
.lx-toolbar-left .lx-icon-button { width: 29px; }
.lx-toolbar-left .lx-icon, .lx-breadcrumb .lx-icon { width: 16px; height: 16px; }
.lx-breadcrumb {
  gap: 8px;
  margin-inline-start: 14px;
  color: var(--lx-muted);
  font-size: 13px;
  white-space: nowrap;
  a { color: inherit; text-decoration: none; -webkit-app-region: no-drag; }
  a:hover { color: var(--lx-accent); }
  strong { color: var(--lx-text); font-size: 16px; font-weight: 620; }
  a ~ strong { font-size: 14px; }
}
#container[data-lx-now-playing="true"] .lx-breadcrumb { margin-inline-start: 0; }
#container[data-lx-now-playing="true"] .lx-toolbar-right { gap: 12px; min-width: 0; }
.fullscreen .lx-toolbar { -webkit-app-region: no-drag; }
.lx-toolbar:has(.lx-breadcrumb a) { border-color: transparent; }
#lx-page-actions:not(:empty) {
  display: flex;
  align-items: center;
  gap: 9px;
  padding-inline-end: 13px;
  border-right: 1px solid var(--lx-line);
  -webkit-app-region: no-drag;
}
.lx-toolbar-immersive {
  padding: 0 3.2vw;
  .lx-brand {
    margin-left: 16px;
    gap: 8px;
    color: #fff;
    letter-spacing: -.066em;
    .lx-icon { width: 24px; height: 24px; object-fit: contain; }
  }
  .lx-toolbar-left .lx-close-detail {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    color: white;
    background: #ffffff14;
    border: 1px solid #ffffff24;
    &:hover { background: #ffffff30; }
  }
  .lx-now-playing-actions { gap: clamp(5px, 1.35vw, 20px); }
}
</style>
