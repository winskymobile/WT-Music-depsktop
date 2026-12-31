<template>
  <aside class="lx-sidebar" :aria-label="$t('lx_ui_navigation')">
    <div class="lx-side-title">
      <ControlBtns v-if="!isFullscreen && appSetting['common.controlBtnPosition'] == 'left'" class="lx-native-left" />
      <router-link class="lx-brand" to="/songList/list" aria-label="WT Music">
        <Icon name="mark" />
        <strong>WT Music</strong>
      </router-link>
    </div>
    <SearchInput class="lx-sidebar-search" />
    <NavBar />
  </aside>
</template>

<script setup>
import { isFullscreen } from '@renderer/store'
import { appSetting } from '@renderer/store/setting'
import Icon from '../../music-ui/Icon.vue'
import ControlBtns from './ControlBtns.vue'
import NavBar from './NavBar.vue'
import SearchInput from '../Toolbar/SearchInput.vue'
</script>

<style lang="less">
.lx-sidebar {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0 clamp(10px, 1.16vw, 16px);
  background: linear-gradient(165deg, color-mix(in srgb, var(--lx-sidebar), #d8e9ee 8%), var(--lx-sidebar) 55%, color-mix(in srgb, var(--lx-sidebar), var(--lx-canvas) 35%));
  border-right: 1px solid var(--lx-line);
}
.lx-side-title {
  display: flex;
  flex: none;
  align-items: center;
  height: var(--lx-tool-height);
  gap: clamp(9px, 1.25vw, 16px);
  padding-left: 7px;
  -webkit-app-region: drag;
  .lx-native-left {
    flex: none;
    gap: 8px;
    width: auto;
    height: auto;
    padding: 0;
    opacity: 1;
    button { width: 12px; height: 12px; }
    button:first-child { background: #ff6059; }
    button:last-child { background: #ffbd44; }
  }
}
.lx-brand {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--lx-text);
  text-decoration: none;
  font: 600 clamp(16px, 1.65vw, 18px)/21px "PingFang SC", -apple-system, sans-serif;
  letter-spacing: -.055em;
  -webkit-app-region: no-drag;
  .lx-icon { width: 23px; height: 23px; }
  strong { white-space: nowrap; font-weight: inherit; }
}
.lx-sidebar-search { margin: 0 3px 17px; }
@media (max-height: 640px) {
  .lx-sidebar-search { margin-bottom: 8px; }
  .lx-brand .lx-icon { width: 20px; height: 20px; }
}

</style>
